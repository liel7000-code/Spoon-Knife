// The "M4" player car: the player's own 3D model (src/assets/m4_all.stl), loaded as-is.
// The STL is one untextured mesh, so at load time we:
//   - turn it into game axes (STL: x = length with the nose at -x, y = width, z = up;
//     game: faces -z, y up), centre it on its length and put the tyres on y = 0
//   - cut the four wheels out of the mesh and use the game's own wheels in the same spots,
//     so they spin and steer
//   - split the rest into paint, window glass and dark lower trim by position
//   - smooth the normals (creased at 35 degrees, so panel edges stay sharp)
// Wheel centres, radius and track were measured from the file.
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import m4Url from './assets/m4_all.stl?url';
import { MAT } from './materials.js';
import { addWheels } from './parts.js';
import { addCockpit } from './carkit.js';

const Z_OFF = 0.068, Y_OFF = 0.031; // centre on length · tyres on the ground
const WHEELS = [[-1.455, 0.31], [1.36, 0.31]]; // STL wheel centres (x, z); radius 0.345
const WHEEL_CUT = 0.365;

export const M4_DIMS = { front: -1.455 - Z_OFF, rear: 1.36 - Z_OFF, trackF: 0.765, trackR: 0.79, r: 0.345 };

const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x05070a, roughness: 0.05, transparent: true, opacity: 0.9, envMapIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false });
const TRIM = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });

let parts = null;
export const m4Ready = fetch(m4Url)
  .then((r) => r.arrayBuffer())
  .then((buf) => { parts = split(new STLLoader().parse(buf)); return parts; })
  .catch((e) => { console.warn('M4 model failed to load', e); });

function split(geo) {
  const src = geo.attributes.position.array, n = src.length / 9;
  const out = { paint: [], glass: [], trim: [] };
  const p = new Float32Array(9);
  for (let t = 0; t < n; t++) {
    let cx = 0, cy = 0, cz = 0, wheel = true;
    for (let k = 0; k < 3; k++) {
      const x = src[t * 9 + k * 3], y = src[t * 9 + k * 3 + 1], z = src[t * 9 + k * 3 + 2];
      cx += x / 3; cy += y / 3; cz += z / 3;
      const near = WHEELS.some(([wx, wz]) => Math.hypot(x - wx, z - wz) < WHEEL_CUT);
      if (!near || Math.abs(y) < 0.56) wheel = false;
      // game axes: x = STL y, y = STL z, z = STL x (a cyclic swap: keeps the winding)
      p[k * 3] = y; p[k * 3 + 1] = z + Y_OFF; p[k * 3 + 2] = x - Z_OFF;
    }
    if (wheel) continue;
    const ay = Math.abs(cy);
    const cabin = cz > 0.955 && cx > -0.95 && cx < 1.85 && ay < 0.88;
    const roof = cz > 1.29 && ay < 0.56 && cx > -0.2 && cx < 1.15;
    const list = cabin && !roof ? out.glass : cz < 0.17 ? out.trim : out.paint;
    for (let i = 0; i < 9; i++) list.push(p[i]);
  }
  const make = (arr) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const s = toCreasedNormals(g, THREE.MathUtils.degToRad(35));
    s.computeBoundingSphere();
    return s;
  };
  return { paint: make(out.paint), glass: make(out.glass), trim: make(out.trim) };
}

// the body surface z at (x, y): the front-most (dir -1) or rear-most (dir 1) paint vertex nearby
function surfaceZ(x, y, dir) {
  if (!parts) return dir * 2.2;
  const a = parts.paint.attributes.position.array;
  let best = dir < 0 ? Infinity : -Infinity;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.abs(a[i] - x) > 0.05 || Math.abs(a[i + 1] - y) > 0.05) continue;
    best = dir < 0 ? Math.min(best, a[i + 2]) : Math.max(best, a[i + 2]);
  }
  return isFinite(best) ? best : dir * 2.2;
}

export function buildM4(root, body, paint) {
  paint.side = THREE.DoubleSide; // the file has a few inward-facing triangles
  const glass = GLASS.clone(), trim = TRIM.clone(); // per car: the cockpit view clips these
  root.userData.clipMats = [paint, glass, trim];
  if (parts) {
    const add = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; body.add(m); return m; };
    add(parts.paint, paint).name = 'body.shell';
    add(parts.trim, trim);
    const g = add(parts.glass, glass, false); g.name = 'glass'; g.renderOrder = 2;
  }
  // the file has no separate lights: small lamps on the body surface where its lights are,
  // so the car shows at night and lights up when braking
  for (const s of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.012), MAT.head);
    head.position.set(s * 0.6, 0.66, surfaceZ(s * 0.6, 0.66, -1) - 0.004); head.rotation.y = s * -0.4; body.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.012), MAT.tail);
    tail.position.set(s * 0.52, 0.86, surfaceZ(s * 0.52, 0.86, 1) + 0.004); tail.rotation.y = s * 0.35; body.add(tail);
  }
  root.userData.exhausts = [new THREE.Vector3(-0.5, 0.28, 2.38), new THREE.Vector3(0.5, 0.28, 2.38)];
  root.userData.exhaust = root.userData.exhausts[0];
  addWheels(root, { front: M4_DIMS.front, rear: M4_DIMS.rear, track: M4_DIMS.trackF, r: M4_DIMS.r, rimR: 0.25, width: 0.27, spokes: 10, style: 'double', rimMat: MAT.gunmetal, caliper: MAT.caliperRed, sidewall: true });
  root.userData.wheels.forEach((w, i) => { if (i >= 2) w.position.x *= M4_DIMS.trackR / M4_DIMS.trackF; });
  addCockpit(root, body, { eye: { x: -0.38, y: 1.13, z: 0.45 }, dashZ: -0.48, dashY: 0.97, maxKmh: 320, roof: (z) => (z < -0.1 ? 0.94 + (z + 0.97) * 0.43 : 1.34) });
}
