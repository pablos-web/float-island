import * as THREE from 'three';

export const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const edge = a => 9 * (1 + .1 * Math.sin(3 * a) + .06 * Math.sin(7 * a + 1));
export const POND = { x: 2.6, z: 2.2, r: 1.9 };

export function heightAt(x, z) {
  const hill = 1.5 * Math.exp(-((x + 3.5) ** 2 + (z + 2.5) ** 2) / 8);
  const bumps = .22 * Math.sin(x * 1.3) * Math.cos(z * 1.1);
  const pond = Math.hypot(x - POND.x, z - POND.z) < POND.r + .5 ? -.55 : 0;
  return hill + (pond || bumps);
}

export const flat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .85, ...extra });

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Builds a faceted disc-like surface from concentric rings.
function surface(rings, segs, point, color) {
  const pos = [], col = [], c = new THREE.Color();
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = point(i, j), b = point(i, (j + 1) % segs), d = point(i + 1, j), e = point(i + 1, (j + 1) % segs);
    for (const tri of [[a, b, d], [b, e, d]]) {
      color(c, tri, i, hash(i * 97 + j * 13 + tri[0][0]));
      for (const p of tri) { pos.push(...p); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return mesh(g, flat(0xffffff, { vertexColors: true }));
}

export function createIsland() {
  const group = new THREE.Group(), S = 56, R = 16;
  const at = (j, f) => { const a = j / S * Math.PI * 2, r = edge(a) * f; return [Math.cos(a) * r, Math.sin(a) * r]; };

  group.add(surface(R, S, (i, j) => {
    const [x, z] = at(j, i / R);
    return [x, heightAt(x, z), z];
  }, (c, [p], i, n) => {
    const sandy = Math.hypot(p[0] - POND.x, p[2] - POND.z) < POND.r + .7;
    c.set(sandy ? 0x9c8a62 : i >= R - 1 ? 0x6f9a55 : 0x3f7d55).offsetHSL(0, 0, (n - .5) * .08);
  }));

  group.add(surface(10, S, (i, j) => {
    const f = 1 - i / 10, [x, z] = at(j, f);
    const jag = i > 0 && i < 10 ? (hash(i * 31 + j) - .5) * 1.1 : 0;
    const y = i === 0 ? heightAt(x, z) : -9.5 * (1 - f) ** .8 + jag;
    return [x, y, z];
  }, (c, tri, i, n) => c.set(i < 2 ? 0x6b4a38 : i < 6 ? 0x54465a : 0x33304a).offsetHSL(0, 0, (n - .5) * .1)));

  const water = mesh(new THREE.CircleGeometry(POND.r + .35, 24).rotateX(-Math.PI / 2),
    flat(0x3fb6c9, { emissive: 0x0c4a5c, roughness: .2, metalness: .3 }), POND.x, -.25, POND.z);
  water.castShadow = false;
  group.add(water);
  return group;
}
