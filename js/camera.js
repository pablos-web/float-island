import * as THREE from 'three';
const { damp, clamp } = THREE.MathUtils;

const VIEWS = {
  overview: { target: [0, -1, 0], distance: 32 },
  crystal: { target: [0, 2, 0], distance: 11 },
  windmill: { target: [-3.5, 3.5, -2.5], distance: 13 },
  cottage: { target: [3, 1, -3], distance: 11 }
};

export function createRig(camera, dom) {
  const mouse = { x: 0, y: 0 }, pointers = new Map(), target = new THREE.Vector3(0, -1, 0);
  let view = VIEWS.overview, zoom = 1, spin = 0, yaw = -1.4, pitch = .9, distance = 70, pinch = 0;

  dom.addEventListener('pointerdown', e => { pointers.set(e.pointerId, e); dom.setPointerCapture(e.pointerId); });
  const release = e => { pointers.delete(e.pointerId); pinch = 0; };
  dom.addEventListener('pointerup', release);
  dom.addEventListener('pointercancel', release);
  dom.addEventListener('pointermove', e => {
    const last = pointers.get(e.pointerId);
    if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }
    if (!last) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 1) spin -= (e.clientX - last.clientX) * .006;
    else {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) zoom = clamp(zoom * pinch / d, .5, 1.8);
      pinch = d;
    }
  });
  dom.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * .001), .5, 1.8); }, { passive: false });

  return {
    go(name) { view = VIEWS[name]; zoom = 1; },
    update(t, dt) {
      yaw = damp(yaw, .5 + spin + mouse.x * 1.2 + Math.sin(t * .07) * .35, 2, dt);
      pitch = damp(pitch, clamp(.3 + mouse.y * .3, .05, .75), 2, dt);
      const fit = Math.max(1, 1.25 / camera.aspect);   // pull back on narrow screens
      distance = damp(distance, view.distance * zoom * fit, 1.6, dt);
      const [x, y, z] = view.target;
      target.set(damp(target.x, x, 2.2, dt), damp(target.y, y, 2.2, dt), damp(target.z, z, 2.2, dt));
      camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
        .multiplyScalar(distance).add(target);
      camera.lookAt(target);
    }
  };
}
