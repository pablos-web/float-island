import * as THREE from 'three';
import { heightAt, flat, mesh } from './island.js';

export function createObjects() {
  const group = new THREE.Group();
  const place = (x, z) => { const g = new THREE.Group(); g.position.set(x, heightAt(x, z), z); group.add(g); return g; };

  const crystal = place(0, 0);
  const gemMat = flat(0x7ff5e6, { emissive: 0x1fbfae, emissiveIntensity: 1, roughness: .2 });
  const gem = mesh(new THREE.OctahedronGeometry(.7), gemMat, 0, 2.2, 0); gem.scale.y = 1.6;
  const ring = mesh(new THREE.TorusGeometry(1.3, .03, 6, 48), gemMat, 0, 2.2, 0);
  const gemLight = new THREE.PointLight(0x4ff0dc, 12, 12);
  gemLight.position.y = 2.2;
  crystal.add(mesh(new THREE.CylinderGeometry(.9, 1.2, .5, 7), flat(0x6d6a80), 0, .2, 0), gem, ring, gemLight);

  const windmill = place(-3.5, -2.5);
  const rotor = new THREE.Group(); rotor.position.set(0, 3, 1);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
    arm.add(mesh(new THREE.BoxGeometry(.45, 1.8, .06), flat(0xe8dcc0), .2, 1.05, 0));
    rotor.add(arm);
  }
  windmill.add(mesh(new THREE.CylinderGeometry(.6, 1, 3.2, 7), flat(0xcbb89a), 0, 1.6, 0),
    mesh(new THREE.ConeGeometry(.85, .9, 7), flat(0x9a4b4b), 0, 3.6, 0), rotor);

  const cottage = place(3, -3); cottage.rotation.y = -.5;
  const glass = flat(0xffcf80, { emissive: 0xffa640, emissiveIntensity: 2 });
  const lamp = new THREE.PointLight(0xffa850, 8, 9); lamp.position.set(0, 1, 1.6);
  const roof = mesh(new THREE.ConeGeometry(1.5, 1.1, 4), flat(0x8c4350), 0, 2, 0); roof.rotation.y = Math.PI / 4;
  cottage.add(mesh(new THREE.BoxGeometry(1.8, 1.5, 1.6), flat(0xd8c7a8), 0, .7, 0), roof,
    mesh(new THREE.BoxGeometry(.45, .45, .05), glass, -.45, .8, .81),
    mesh(new THREE.BoxGeometry(.45, .8, .05), glass, .4, .4, .81), lamp);

  let pulse = 0, speed = .6, targetSpeed = .6, lit = true;
  const items = {
    crystal: { object: crystal, caption: 'The heart crystal. Click it to send out a pulse.', act: () => { pulse = 1; } },
    windmill: { object: windmill, caption: 'The windmill. Click it to change the wind.', act: () => { targetSpeed = targetSpeed > 1 ? .6 : 4; } },
    cottage: { object: cottage, caption: 'The cottage. Click it to switch the lamps.', act: () => { lit = !lit; } }
  };
  for (const [key, item] of Object.entries(items)) item.object.userData.key = key;

  function update(t, dt) {
    pulse *= Math.exp(-dt * 1.5);
    gem.rotation.y = t * .6; gem.position.y = 2.2 + Math.sin(t * 1.4) * .2;
    ring.rotation.set(Math.PI / 2 + Math.sin(t * .7) * .4, t * .5, 0);
    ring.scale.setScalar(1 + pulse * 1.5);
    gemMat.emissiveIntensity = 1 + pulse * 2;
    gemLight.intensity = 12 + pulse * 70;
    speed = THREE.MathUtils.damp(speed, targetSpeed, 2, dt);
    rotor.rotation.z -= speed * dt;
    glass.emissiveIntensity = THREE.MathUtils.damp(glass.emissiveIntensity, lit ? 2 : .05, 6, dt);
    lamp.intensity = glass.emissiveIntensity * 4;
  }
  return { group, items, update };
}
