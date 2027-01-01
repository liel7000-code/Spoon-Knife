// Driving, rivals, drift scoring, camera, sound and screens.
{
const $ = id => document.getElementById(id), LAPS = 2, G = 17;
const PAINTS = [['#ffb612', 'Yellow'], ['#e8402a', 'Red'], ['#1fa2d6', 'Blue'], ['#f3f1ec', 'White'], ['#8ac926', 'Lime']];
const coarse = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('touch');
if (coarse) document.body.classList.add('touch');
$('help').textContent = coarse ? 'Your jeep accelerates by itself. Slide the left pad to steer, hold Drift to slide, tap Hand brake for tight turns.' : 'Arrows or WASD to drive, Space to drift, X for the hand brake, Shift to boost, R to reset, Esc to pause.';

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const hdr = canRender(renderer, THREE.HalfFloatType), gpuDust = canRender(renderer, THREE.FloatType), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dust = gpuDust ? makeParticles(renderer) : null, mirror = makeMirror(renderer, hdr), blur = hdr ? makeBlur(renderer) : null;
renderer.autoClear = true;
let ratio = Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(ratio);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .3, 1400);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rally.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rally.' + k, JSON.stringify(v)); } catch {} } };
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); const c = renderer.domElement, k = .6; blur?.size(c.width, c.height); mirror.size(c.width * k, c.height * k); cam.aspect = w / h;
  cam.userData.fov = clamp(2 * Math.atan(Math.tan(.5) / cam.aspect) * 57.3, 56, 78);
}
addEventListener('resize', resize); resize();

let track = store.get('track', 'snow'), paint = store.get('paint', 0), muted = store.get('muted', false);
if (!THEMES[track]) track = 'snow';
if (!PAINTS[paint]) paint = 0;
let world, cars = [], me, mode = 'menu', clock = 0, count = 0, msgT = 0;

// --- spray, falling snow, tyre marks
const PMAX = 900, pp = new Float32Array(PMAX * 3), pa = new Float32Array(PMAX), ps = new Float32Array(PMAX), pv = [];
for (let i = 0; i < PMAX; i++) pv.push({ x: 0, y: 0, z: 0, t: 0, life: 1, s: 1, a: 1 });
const pgeo = new THREE.BufferGeometry();
pgeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute('a', new THREE.BufferAttribute(pa, 1)); pgeo.setAttribute('s', new THREE.BufferAttribute(ps, 1));
const pmat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() }, k: { value: 500 } },
  vertexShader: 'attribute float a,s; uniform float k; varying float v; void main(){ v=a; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(s*k/max(-p.z,.5),k*.5); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'uniform vec3 c; varying float v; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*(1.06-.16*gl_PointCoord.y),v*smoothstep(1.,.15,d));\n#include <colorspace_fragment>\n}'
});
const puffs = new THREE.Points(pgeo, pmat); puffs.frustumCulled = false; puffs.renderOrder = 5; scene.add(dust ? dust.pts : puffs); // the CPU version only runs where the GPU one cannot
let pn = 0;
function puff(x, y, z, vx, vy, vz, s, life, a) { if (dust) return; const q = pv[pn], i = pn * 3; pn = (pn + 1) % PMAX; pp[i] = x; pp[i+1] = y; pp[i+2] = z; q.x = vx; q.y = vy; q.z = vz; q.t = q.life = life; q.s = s; q.a = a; }
function stepPuffs(dt) {
  for (let i = 0; i < PMAX; i++) {
    const q = pv[i]; if (q.t <= 0) { pa[i] = 0; ps[i] = 0; continue; }
    q.t -= dt; const k = Math.max(q.t / q.life, 0), dr = Math.exp(-1.8 * dt);
    pp[i*3] += q.x * dt; pp[i*3+1] += q.y * dt; pp[i*3+2] += q.z * dt; q.x *= dr; q.z *= dr; q.y = q.y * dr - 2.2 * dt;
    pa[i] = q.a * k * Math.min(1, (1 - k) * 8 + .3); ps[i] = q.s * (1 + (1 - k) * 2.6);
  }
  for (const k of ['position', 'a', 's']) pgeo.attributes[k].needsUpdate = true;
}
const FL = 420, fp = new Float32Array(FL * 3).map(() => Math.random() * 50), fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const flakes = new THREE.Points(fgeo, new THREE.PointsMaterial({ size: .13, color: '#fff', transparent: true, opacity: .8, map: glowTex, depthWrite: false })); flakes.frustumCulled = false; scene.add(flakes);
function stepFlakes(dt) {
  const fall = track === 'snow' ? 2.6 : .2, wind = track === 'snow' ? 1.5 : 7, w = (v, c) => { const r = (v - c + 25) % 50; return c - 25 + (r < 0 ? r + 50 : r); };
  for (let i = 0; i < FL * 3; i += 3) { fp[i] = w(fp[i] + wind * dt, cam.position.x); fp[i+1] = w(fp[i+1] - fall * dt, cam.position.y); fp[i+2] = w(fp[i+2] + Math.sin(i + clock) * dt, cam.position.z); }
  fgeo.attributes.position.needsUpdate = true;
}
const SK = 1400, sp = new Float32Array(SK * 12), sc = new Float32Array(SK * 16), sgeo = new THREE.BufferGeometry(), si = [];
for (let i = 0; i < SK; i++) si.push(i*4, i*4+1, i*4+2, i*4+2, i*4+1, i*4+3);
sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sgeo.setAttribute('color', new THREE.BufferAttribute(sc, 4)); sgeo.setIndex(si);
const skid = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
skid.frustumCulled = false; skid.renderOrder = 1; scene.add(skid);
let sn = 0; const ink = new THREE.Color();
function mark(c, w, x, z, alpha) {
  const o = c.marks[w], y = world.height(x, z) + .05;
  if (!o || Math.hypot(x - o.x, z - o.z) > 6) { c.marks[w] = { x, y, z, a: 0 }; return; }
  const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .7) return;
  const nx = -dz / l * .27, nz = dx / l * .27, k = sn * 12, q = sn * 16; sn = (sn + 1) % SK;
  const L = o.nx === undefined ? [nx, nz] : [o.nx, o.nz];
  sp.set([o.x - L[0], o.y, o.z - L[1], o.x + L[0], o.y, o.z + L[1], x - nx, y, z - nz, x + nx, y, z + nz], k);
  for (let i = 0; i < 4; i++) sc.set([ink.r, ink.g, ink.b, i < 2 ? o.a : alpha], q + i * 4);
  c.marks[w] = { x, y, z, a: alpha, nx, nz }; sgeo.attributes.position.needsUpdate = sgeo.attributes.color.needsUpdate = true;
}

// --- cars
function addCar(color, num, skill, lane) {
  const j = makeJeep(color, num); scene.add(j.g);
  return { ...j, color, skill, lane, marks: [], n: new THREE.Vector3(0, 1, 0), inp: { steer: 0, gas: 0, brake: 0, hand: 0, boost: 0, park: 0 } };
}
function place(c, prog, lane) {
  const N = world.N, i = ((Math.round(prog) % N) + N) % N, p = world.path[i];
  Object.assign(c, { x: p.x - p.dz * lane, z: p.z + p.dx * lane, yaw: Math.atan2(p.dx, p.dz), vx: 0, vz: 0, vy: 0, yr: 0, idx: i, prog, air: 0, slip: 0, speed: 0, vf: 0, stuck: 0, steerA: 0, spin: 0, roll: 0, pitch: 0, squat: 0, sqV: 0, burst: 0, lock: 0, off: 0, marks: [] });
  c.y = world.height(c.x, c.z); c.gy = c.y;
}
function grid() {
  [-7, -7, -4, -4].forEach((p, i) => { const c = cars[(i + 1) % 4]; place(c, p + 1, i % 2 ? 3 : -3); Object.assign(c, { boost: .35, lapT: 0, finish: 0, best: 0, lapDone: 0, score: 0 }); });
  Object.assign(drift, { pts: 0, t: 0, idle: 0, best: 0 });
}
const fv = new THREE.Vector3(), lv = new THREE.Vector3(), uv = new THREE.Vector3(), tn = new THREE.Vector3(), m4 = new THREE.Matrix4();

function drive(c, dt) {
  const T = world.T, I = c.inp, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -fz, rz = fx;
  let vf = c.vx * fx + c.vz * fz, vr = c.vx * rx + c.vz * rz;
  const spd = Math.hypot(vf, vr), onIce = world.ice && c.gy < .06, wet = world.water && c.gy < -.12, rough = c.off > HALF_ROAD + 2.5;
  const grip = T.grip * (onIce ? .42 : 1) * (I.park ? .38 : I.hand ? .55 : 1) * (rough ? .85 : 1), ground = c.air < .08;
  c.onIce = onIce; c.wet = wet; c.lock += ((I.park ? 1 : 0) - c.lock) * Math.min(1, dt * 14); c.steerA += (I.steer - c.steerA) * Math.min(1, dt * 9);
  const s = Math.atan2(vr, Math.abs(vf) + 1.5); c.slip = s;
  const boosting = I.boost && c.boost > 0 && vf > 2; c.boosting = boosting;
  if (boosting) c.boost = Math.max(0, c.boost - dt * .3);
  if (ground) {
    const top = T.top * c.skill * (boosting ? 1.28 : 1) * (rough ? .72 : 1);
    vf += I.gas * (1 - c.lock) * (15 * (onIce ? .75 : 1) + (boosting ? 13 : 0)) * Math.max(-.6, 1 - vf / top) * dt;
    if (I.brake) vf += (vf > .5 ? -22 * (onIce ? .5 : 1) : vf > -10 ? -8 : 0) * dt;
    if (I.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 4.5 * dt);
    // hand brake: the rear wheels lock, so the jeep sheds speed and the tail swings round
    if (I.park) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 12.5 * (onIce ? .5 : 1) * dt);
    if (wet) vf -= vf * .45 * dt;
    vf -= vf * (I.gas ? .03 : .28) * dt + (fx * c.n.x + fz * c.n.z) * -G * .6 * dt;
    const dv = clamp(-vr * 9 * dt, -grip * dt, grip * dt); vr += dv;
    vf += Math.abs(dv) * .42 * Math.abs(Math.sin(s)) * Math.sign(vf) * I.gas;
    const want = -c.steerA * (1.5 + (I.park ? 1.5 : I.hand ? .65 : 0)) * clamp(Math.abs(vf) / 8, 0, 1) * Math.sign(vf) * (1 - .3 * Math.min(spd / 45, 1)) - s * (I.park ? .55 : 1.7) * clamp(spd / 8, 0, 1) * (vf > 0 ? 1 : 0);
    c.yr += (want - c.yr) * Math.min(1, dt * 7);
  } else c.yr *= 1 - dt * .5;
  c.yaw += c.yr * dt; c.vx = fx * vf + rx * vr; c.vz = fz * vf + rz * vr;
  c.x = clamp(c.x + c.vx * dt, -300, 300); c.z = clamp(c.z + c.vz * dt, -300, 300); c.vf = vf; c.speed = spd;

  // ground contact: the jeep rests on its four wheels, and leaves the ground over crests
  const h = WHEELS.map(([a, b]) => world.height(c.x - rx * a + fx * b, c.z - rz * a + fz * b)); c.h = h;
  const gy = (h[0] + h[1] + h[2] + h[3]) / 4, rate = clamp((gy - c.gy) / dt, -20, 9); c.gy = gy;
  c.vy -= G * dt; c.y += c.vy * dt;
  if (c.y <= gy) {
    if (c.air > .3) { c.sqV -= Math.min(-c.vy * .32, 4); c.burst = 1; for (let i = 0; i < 12; i++) puff(c.x + (Math.random() - .5) * 3, gy + .2, c.z + (Math.random() - .5) * 3, c.vx * .5 + (Math.random() - .5) * 7, 1 + Math.random() * 2.5, c.vz * .5 + (Math.random() - .5) * 7, .9, .9, .6); if (c === me) thud(.5); }
    c.y = gy; c.vy = rate; c.air = 0;
  } else if (c.y - gy < .12 && c.vy < 1) { c.y = gy; c.vy = rate; c.air = 0; } else c.air += dt;
  if (c.air < .08) {
    fv.set(fx * WHEEL_Z * 2, (h[0] + h[1] - h[2] - h[3]) / 2, fz * WHEEL_Z * 2); lv.set(-rx * WHEEL_X * 2, (h[0] + h[2] - h[1] - h[3]) / 2, -rz * WHEEL_X * 2);
    c.n.lerp(tn.crossVectors(fv, lv).normalize(), Math.min(1, dt * 14)).normalize();
  } else c.n.lerp(tn.set(-fx * .06, 1, -fz * .06), dt * .8).normalize();

  // trees and rocks
  for (const o of world.solids) {
    const dx = c.x - o.x, dz = c.z - o.z, r = o.r + 1.3; if (dx > r || dx < -r || dz > r || dz < -r) continue;
    const d = Math.hypot(dx, dz) || .01; if (d >= r) continue;
    const nx = dx / d, nz = dz / d, v = c.vx * nx + c.vz * nz; c.x = o.x + nx * r; c.z = o.z + nz * r;
    if (v < 0) { c.vx -= nx * v * 1.45; c.vz -= nz * v * 1.45; if (c === me && v < -5) { thud(1); dropDrift(); } }
  }
  // place along the track
  const N = world.N; let bd = 1e9, bi = c.idx;
  for (let k = -12; k <= 12; k++) { const i = (c.idx + k + N) % N, p = world.path[i], d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  let step = bi - c.idx; if (step > N / 2) step -= N; if (step < -N / 2) step += N;
  c.prog += step; c.idx = bi; c.off = Math.sqrt(bd);
  c.spin += vf * dt / WHEEL_R + (I.gas && Math.abs(s) > .25 ? dt * 9 : 0); c.rear = (c.rear || 0) + (vf * dt / WHEEL_R + (I.gas && Math.abs(s) > .25 ? dt * 9 : 0)) * (1 - c.lock);
  const ar = clamp(c.yr * vf * .006, -.11, .11); c.roll += (ar - c.roll) * dt * 7;
  c.pitch += ((I.brake ? .05 : 0) - I.gas * .03 - (boosting ? .04 : 0) - c.pitch) * dt * 6;
  c.sqV += (-c.squat * 130 - c.sqV * 11) * dt; c.squat = clamp(c.squat + c.sqV * dt, -.3, .2);

  if (ground && spd > 5) {
    const a = Math.abs(s), loose = onIce ? .35 : 1;
    if (Math.random() < dt * (12 + a * 130 + (I.gas ? 12 : 0)) * loose) for (const w of [1, -1]) {
      const k = .25 + a * .9, x = c.x - fx * 1.7 + rx * w, z = c.z - fz * 1.7 + rz * w;
      puff(x, gy + .25, z, c.vx * .35 + rx * vr * .5 + (Math.random() - .5) * 4, 1.2 + Math.random() * 3 * k, c.vz * .35 + rz * vr * .5 + (Math.random() - .5) * 4, .45 + k * .8 * Math.random(), .6 + Math.random() * .7, .22 + k * .42);
    }
    if (!wet && (c === me || spd > 12)) for (const w of [1, -1]) mark(c, w, c.x - fx * WHEEL_Z + rx * w * WHEEL_X, c.z - fz * WHEEL_Z + rz * w * WHEEL_X, clamp(.16 + a * .8 + c.lock * .4, 0, .65) * (onIce ? .5 : 1));
  } else c.marks.length = 0, delete c.marks[-1];
}

function steerAI(c, dt) {
  const N = world.N, I = c.inp, la = Math.round(2.5 + c.speed * .13), p = world.path[(c.idx + la) % N];
  const tx = p.x - p.dz * c.lane, tz = p.z + p.dx * c.lane;
  let e = Math.atan2(tx - c.x, tz - c.z) - Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)); e = Math.atan2(Math.sin(e), Math.cos(e));
  let bend = 0; for (let k = 0; k < 4 + c.speed * .32; k++) bend = Math.max(bend, Math.abs(world.path[(c.idx + k) % N].bend));
  const safe = Math.sqrt(world.T.grip * 1.02 / Math.max(bend, .002)) * (c.onIce ? .85 : 1);
  I.steer = clamp(-e * 2.4, -1, 1); I.hand = Math.abs(e) > .55 && c.speed > 15 ? 1 : 0;
  I.gas = c.speed < safe ? 1 : .15; I.brake = c.speed > safe * 1.25 ? 1 : 0;
  const lead = me && c !== me ? c.prog - me.prog : 0; c.skill = c.base * (lead > 12 ? .9 : lead < -15 ? 1.07 : 1);
  I.boost = bend < .006 && c.boost > .5 ? 1 : 0; c.boost = Math.min(1, c.boost + dt * .025);
  c.stuck = c.speed < 2.5 ? c.stuck + dt : 0;
  if (c.stuck > 2.5 || c.off > 45) recover(c);
}
function recover(c) { place(c, c.prog, clamp(c.lane, -4, 4)); c.y += 1; if (c === me) blur?.cut(); }

function bump() {
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01;
    if (d > 3.1 || Math.abs(a.y - b.y) > 2) continue;
    const nx = dx / d, nz = dz / d, o = (3.1 - d) / 2, v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
    if (v < 0) { const k = v * .7; a.vx += nx * k; a.vz += nz * k; b.vx -= nx * k; b.vz -= nz * k; if (v < -4 && (a === me || b === me)) thud(.6); }
  }
}

function pose(c) {
  fv.set(Math.sin(c.yaw), 0, Math.cos(c.yaw)); uv.copy(c.n); lv.crossVectors(uv, fv).normalize(); fv.crossVectors(lv, uv);
  c.g.quaternion.setFromRotationMatrix(m4.makeBasis(lv, uv, fv)); c.g.position.set(c.x, c.y, c.z);
  c.hull.position.y = c.squat + .04; c.hull.rotation.set(c.pitch, 0, c.roll);
  c.wheels.forEach((w, i) => {
    const [a, b] = WHEELS[i], plane = c.y + lv.y * a + fv.y * b;
    const t = WHEEL_R + (c.air > .08 ? -.16 : clamp((c.h ? c.h[i] : plane) - plane, -.2, .2)); w.steer.position.y += (t - w.steer.position.y) * .35;
    if (i < 2) w.steer.rotation.y = -clamp(c.steerA * .42 + clamp(c.slip, -.6, .6) * .7, -.6, .6);
    w.spin.rotation.x = i < 2 ? c.spin : c.rear || 0;
  });
  c.tail.material.emissiveIntensity = c.inp.brake || c.inp.hand || c.inp.park ? 3 : .7;
  c.flames.forEach(f => { f.visible = !!c.boosting; const k = 1 + Math.random() * .8; f.scale.set(k, k, 1); });
}
// each jeep feeds two emitters behind its rear wheels
function emit(dt) {
  dust.ep.forEach((e, i) => {
    const c = cars[i >> 1], w = i & 1 ? 1 : -1, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -fz, rz = fx, vr = c.vx * rx + c.vz * rz, a = Math.min(Math.abs(c.slip), 1.1);
    const on = c.air < .08 && c.speed > 3 ? clamp(c.speed / 16, 0, 1) : 0, slip = a * 3.6 + c.lock * 2.2 + (c.boosting ? .8 : 0);
    e.set(c.x - fx * 2.15 + rx * w * WHEEL_X, c.y + .2, c.z - fz * 2.15 + rz * w * WHEEL_X, on * (.35 + slip + (c.wet ? 1.4 : 0)) * (c.onIce ? .45 : 1) + c.burst * 9);
    dust.ev[i].set(c.vx * .42 + rx * vr * .45 - fx * 1.5, 1 + a * 1.6, c.vz * .42 + rz * vr * .45 - fz * 1.5, 1.1 + a * 2.4 + c.burst * 3 + (c.wet ? 2 : 0)); dust.wet[i] = c.wet ? 1 : 0;
  });
  for (const c of cars) c.burst = Math.max(0, c.burst - dt * 6);
}

// --- drift scoring
const drift = { pts: 0, t: 0, idle: 0, best: 0 };
function dropDrift() { if (drift.pts > 50) say('Lost it', .8); drift.pts = drift.t = 0; }
function scoreDrift(dt) {
  const a = Math.abs(me.slip), on = a > .2 && me.vf > 8 && me.air < .5;
  if (on) { drift.t += dt; drift.idle = 0; drift.pts += me.speed * Math.min(a, .9) * dt * 11 * mult(); me.boost = Math.min(1, me.boost + dt * .16 * (1 + a)); }
  else if (drift.pts) { drift.idle += dt; if (drift.idle > .7) { if (drift.pts > 80) { me.score += drift.pts; drift.best = Math.max(drift.best, drift.pts); } drift.pts = drift.t = 0; } }
}
const mult = () => Math.min(5, 1 + Math.floor(drift.t / 1.4));

// --- input
const keys = {}, pad = { steer: 0 };
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'h', ShiftLeft: 'b', ShiftRight: 'b', KeyX: 'x', KeyH: 'x' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'race') pause(); else if (mode === 'pause') resume(); }
  if (mode !== 'race') return;
  if (MAP[e.code]) { keys[MAP[e.code]] = 1; e.preventDefault(); }
  if (e.code === 'KeyR' && !e.repeat) { recover(me); dropDrift(); }
});
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const sEl = $('steer');
const slide = e => { const r = sEl.getBoundingClientRect(), w = r.width / 2 - 34; pad.steer = clamp((e.clientX - r.left - r.width / 2) / w, -1, 1); $('knob').style.transform = `translateX(${pad.steer * w}px)`; };
sEl.addEventListener('pointerdown', e => { sEl.setPointerCapture(e.pointerId); slide(e); });
sEl.addEventListener('pointermove', e => { if (sEl.hasPointerCapture(e.pointerId)) slide(e); });
for (const t of ['pointerup', 'pointercancel']) sEl.addEventListener(t, () => { pad.steer = 0; $('knob').style.transform = ''; });
for (const k of ['drift', 'boost', 'brake', 'hand']) {
  const b = $('t' + k);
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); pad[k] = 1; b.classList.add('on'); });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { pad[k] = 0; b.classList.remove('on'); });
}
for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
function readInput() {
  const I = me.inp; I.steer = clamp((keys.r ? 1 : 0) - (keys.l ? 1 : 0) + Math.sign(pad.steer) * Math.abs(pad.steer) ** 1.3, -1, 1);
  I.brake = keys.d || pad.brake ? 1 : 0; I.gas = keys.u || coarse && !I.brake ? 1 : 0; I.hand = keys.h || pad.drift ? 1 : 0; I.boost = keys.b || pad.boost ? 1 : 0; I.park = keys.x || pad.hand ? 1 : 0;
}

// --- sound
let au;
function sound() {
  if (au) { au.c.resume(); return; }
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createGain(); out.gain.value = muted ? 0 : .5; out.connect(c.destination);
    const eg = c.createGain(), lp = c.createBiquadFilter(); eg.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(eg).connect(out);
    const os = [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 1.51, .2]].map(([t, k, v]) => { const o = c.createOscillator(), q = c.createGain(); o.type = t; q.gain.value = v; o.connect(q).connect(lp); o.start(); return [o, k]; });
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; s.loop = true; q.type = type; q.frequency.value = f; v.gain.value = 0; s.connect(q).connect(v).connect(out); s.start(); return v; };
    au = { c, out, eg, lp, os, slide: loop('bandpass', 900), jet: loop('lowpass', 420) };
  } catch { au = null; }
}
function beep(f, t) { if (!au) return; const o = au.c.createOscillator(), g = au.c.createGain(), n = au.c.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.3, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(au.out); o.start(); o.stop(n + t); }
function thud(v) { if (!au || mode !== 'race') return; const o = au.c.createOscillator(), g = au.c.createGain(), n = au.c.currentTime; o.frequency.setValueAtTime(110, n); o.frequency.exponentialRampToValueAtTime(35, n + .2); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + .25); o.connect(g).connect(au.out); o.start(); o.stop(n + .26); }
function hum() {
  if (!au) return; const n = au.c.currentTime, on = mode === 'race' ? 1 : 0, v = Math.abs(me.vf), gear = Math.min(4, Math.floor(v / 10)), rev = clamp((v - gear * 10) / 12, 0, 1);
  const f = 48 + rev * 62 + gear * 7 + me.inp.gas * 8 + Math.min(Math.abs(me.slip), .6) * 24; for (const [o, k] of au.os) o.frequency.setTargetAtTime(f * k, n, .05);
  au.lp.frequency.setTargetAtTime(350 + me.inp.gas * 500 + rev * 500, n, .06); au.eg.gain.setTargetAtTime(on * (.12 + me.inp.gas * .1), n, .06);
  au.slide.gain.setTargetAtTime(on * (me.air < .1 ? clamp(Math.abs(me.slip) - .1, 0, .6) * clamp(me.speed / 20, 0, 1) * .6 : 0), n, .06); au.jet.gain.setTargetAtTime(on * (me.boosting ? .7 : 0), n, .05);
}

// --- screen readouts
const mc = $('map').getContext('2d'); let lastUI = 0;
const clockText = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function say(t, s) { $('msg').textContent = t; msgT = s; }
function rank(c) { const key = k => k.finish ? 1e6 - k.finish : k.prog; return 1 + cars.filter(o => o !== c && key(o) > key(c)).length; }
function readouts(now) {
  $('fill').style.transform = `scaleX(${me.boost})`;
  const dr = drift.pts > 60; $('drift').style.opacity = dr ? 1 : 0; if (dr) { $('dpts').textContent = Math.round(drift.pts); $('dmul').textContent = mult() > 1 ? '×' + mult() : ''; }
  if (now - lastUI < 90) return; lastUI = now;
  $('kmh').textContent = Math.round(Math.abs(me.vf) * 3.6); $('pos').textContent = rank(me); $('time').textContent = clockText(clock);
  $('lap').textContent = `Lap ${clamp(Math.floor(me.prog / world.N) + 1, 1, LAPS)} of ${LAPS}`; $('score').textContent = 'Drift ' + Math.round(me.score);
  const k = 200 / 540, P = v => 110 + v * k; mc.clearRect(0, 0, 220, 220); mc.beginPath(); for (const p of world.path) mc.lineTo(P(p.x), P(p.z)); mc.closePath();
  mc.lineJoin = 'round'; mc.strokeStyle = '#1a1226c0'; mc.lineWidth = 15; mc.stroke(); mc.strokeStyle = '#fff'; mc.lineWidth = 7; mc.stroke();
  for (const c of [...cars].reverse()) { mc.beginPath(); mc.arc(P(c.x), P(c.z), c === me ? 12 : 8, 0, 7); mc.fillStyle = c.color; mc.fill(); mc.lineWidth = 4; mc.strokeStyle = '#1a1226'; mc.stroke(); }
}

// --- camera
let cx = 0, cz = 1, orbit = 0; const look = new THREE.Vector3(), goal = new THREE.Vector3();
function film(dt, snap) {
  const tall = cam.aspect < .8;
  if (mode === 'menu') {
    orbit += dt * .16; const a = me.yaw + .75 + Math.sin(orbit) * .55, d = tall ? 10 : 8;
    cam.position.set(me.x + Math.sin(a) * d, 0, me.z + Math.cos(a) * d); cam.position.y = Math.max(me.y + 1.5, world.height(cam.position.x, cam.position.z) + .7);
    cam.lookAt(me.x, me.y + (tall ? -1.3 : .2), me.z); cam.fov = tall ? 62 : 50; cam.updateProjectionMatrix(); return;
  }
  // look partly where the jeep points and partly where it travels, so a slide shows its side
  const w = clamp(me.speed / 10, 0, 1) * (me.vf > -1 ? .6 : 0), sp = me.speed || 1;
  let tx = Math.sin(me.yaw) * (1 - w) + me.vx / sp * w, tz = Math.cos(me.yaw) * (1 - w) + me.vz / sp * w; const k = snap ? 1 : 1 - Math.exp(-5 * dt);
  cx += (tx - cx) * k; cz += (tz - cz) * k; const l = Math.hypot(cx, cz) || 1, d = (tall ? 10 : 8.8) + me.speed * .035;
  goal.set(me.x - cx / l * d, me.y + (tall ? 4.9 : 3.9), me.z - cz / l * d); goal.y = Math.max(goal.y, world.height(goal.x, goal.z) + 1.3);
  cam.position.x = goal.x; cam.position.z = goal.z; cam.position.y += (goal.y - cam.position.y) * (snap ? 1 : 1 - Math.exp(-9 * dt));
  look.set(me.x + cx / l * 5, me.y + 1.6, me.z + cz / l * 5); cam.lookAt(look);
  const f = cam.userData.fov + clamp(me.speed - 18, 0, 30) * .3 + (me.boosting ? 5 : 0); cam.fov += (f - cam.fov) * (snap ? 1 : dt * 4); cam.updateProjectionMatrix();
}

// --- flow
function load() {
  document.body.classList.add('loading');
  setTimeout(() => {
    if (world) { scene.remove(world.group); world.dispose(); }
    world = makeWorld(track, renderer); scene.add(world.group); const T = world.T;
    scene.environment = world.env; scene.fog = new THREE.Fog(T.fog, 60, T.fogFar); pmat.uniforms.c.value.set(T.puff); ink.set(T.rut).multiplyScalar(.6);
    world.mirrorTex.value = mirror.tex; blur?.cut();
    if (dust) { dust.U.th.value = world.heights; dust.D.c.value.set(T.puff); dust.D.sun.value.set(T.sun); dust.U.wind.value.set(track === 'snow' ? .8 : 2.4, .1, .4); dust.reset(); }
    flakes.material.color.set(T.puff); sc.fill(0); sgeo.attributes.color.needsUpdate = true; for (const q of pv) q.t = 0;
    if (!cars.length) dress(); applyFx(); toMenu(); document.body.classList.remove('loading');
  }, 30);
}
function dress() {
  for (const c of cars) { scene.remove(c.g); c.g.traverse(o => { if (o.material) { if (o.material.map !== glowTex) o.material.map?.dispose(); o.material.dispose(); } }); }
  const rest = PAINTS.filter((_, i) => i !== paint), nums = ['4412', '4458', '4493'];
  me = addCar(PAINTS[paint][0], '4400', 1, 0); cars = [me, ...nums.map((n, i) => addCar(rest[i][0], n, 1, [-3.2, 3.2, .6][i]))]; cars.forEach((c, i) => c.base = [1, .97, .93, .89][i]);
  blur?.track(cars.flatMap(c => c.moving));
}
function toMenu() { mode = 'menu'; document.body.classList.remove('race', 'end'); $('done').hidden = $('paused').hidden = true; grid(); me.base = .8; place(me, 6, 0); picks(); }
function start() { sound(); me.base = me.skill = 1; grid(); mode = 'race'; count = 3.6; clock = 0; document.body.classList.remove('end'); document.body.classList.add('race'); $('done').hidden = $('paused').hidden = true; cx = Math.sin(me.yaw); cz = Math.cos(me.yaw); pad.steer = 0; for (const k in keys) keys[k] = 0; film(0, true); blur?.cut(); document.activeElement?.blur(); }
function pause() { if (mode !== 'race') return; mode = 'pause'; $('paused').hidden = false; hum(); $('resume').focus(); }
function resume() { mode = 'race'; $('paused').hidden = true; document.activeElement?.blur(); }
function finish() {
  me.finish = clock; const r = rank(me); if (drift.pts > 80) { me.score += drift.pts; drift.best = Math.max(drift.best, drift.pts); } drift.pts = 0;
  const old = store.get('best.' + track, null), nb = !old || me.finish < old; if (nb) store.set('best.' + track, me.finish);
  const top = store.get('drift.' + track, 0); if (me.score > top) store.set('drift.' + track, me.score);
  $('place').textContent = ['First place', 'Second place', 'Third place', 'Fourth place'][r - 1];
  $('stats').innerHTML = [['Race time', clockText(me.finish)], [nb ? 'New best time' : 'Best time', clockText(nb ? me.finish : old)], ['Best lap', clockText(me.best)], ['Drift score', Math.round(me.score)], ['Longest drift', Math.round(drift.best)], ['Top drift score', Math.round(Math.max(top, me.score))]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  mode = 'end'; document.body.classList.remove('race'); document.body.classList.add('end'); $('done').hidden = false; $('again').focus(); hum();
}
function picks() {
  document.querySelectorAll('#tracks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === track));
  document.querySelectorAll('#paints button').forEach((b, i) => b.setAttribute('aria-pressed', i === paint));
  $('mute').textContent = 'Sound: ' + (muted ? 'off' : 'on');
}
$('paints').innerHTML = PAINTS.map(([c, n]) => `<button aria-label="${n}" style="background:${c}"></button>`).join('');
document.querySelectorAll('#paints button').forEach((b, i) => b.addEventListener('click', () => { if (!world || i === paint) return; paint = i; store.set('paint', i); dress(); applyFx(); toMenu(); }));
document.querySelectorAll('#tracks button').forEach(b => b.addEventListener('click', () => { if (b.dataset.t === track) return; track = b.dataset.t; store.set('track', track); load(); }));
const on = (id, f) => $(id).addEventListener('click', f);
on('go', start); on('again', start); on('restart', start); on('other', toMenu); on('quit', toMenu); on('pausebtn', pause); on('resume', resume);
// --- effect switches
const FXS = [['blur', 'Motion blur'], ['mirror', 'Reflections'], ['dust', 'Particles'], ['scatter', 'Snow and sand glow'], ['pbr', 'PBR materials'], ['detail', 'Ground detail']];
const fx = Object.assign({ blur: true, mirror: true, dust: true, scatter: true, pbr: true, detail: true }, store.get('fx', {}));
function applyFx() {
  scatterOn.value = fx.scatter ? 1 : 0; mirrorOn.value = fx.mirror ? 1 : 0; (dust ? dust.pts : puffs).visible = fx.dust;
  if (world) { scene.environment = fx.pbr ? world.env : null; world.ground.material.normalScale.setScalar(fx.pbr ? 1 : 0); }
  for (const c of cars) c.hull.children[0].material.clearcoat = fx.pbr ? 1 : 0;
  $('fxlist').innerHTML = FXS.map(([k, n]) => `<button id="fx-${k}" aria-pressed="${!!fx[k]}"><span>${n}</span><b>${fx[k] ? 'On' : 'Off'}</b></button>`).join('');
  $('fxnote').textContent = !hdr ? 'This device cannot draw motion blur.' : calm ? 'Motion blur is off because Reduce Motion is on in your device settings.' : !dust ? 'This device uses the simpler particles.' : 'Tap an effect to compare. From the main menu, the jeep keeps driving while you do.';
}
$('fxlist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.id.slice(3); fx[k] = !fx[k]; store.set('fx', fx); blur?.cut(); applyFx(); });
for (const id of ['fxopen', 'fxopen2']) on(id, () => { $('fx').hidden = false; document.body.classList.add('fx'); });
on('fxdone', () => { $('fx').hidden = true; document.body.classList.remove('fx'); });
on('mute', () => { muted = !muted; store.set('muted', muted); if (au) au.out.gain.value = muted ? 0 : .5; picks(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); au?.c.suspend(); } else au?.c.resume(); });

function tick(dt) {
  const racing = mode === 'race', hold = racing && count > .6;
  if (racing && count > 0) {
    const a = Math.ceil(count - .6); count -= dt; const b = Math.ceil(count - .6);
    if (a !== b || !$('msg').textContent) { if (b > 0) { say(b, 1.1); beep(440, .18); } else if (a > 0) { say('Go!', .8); beep(880, .5); } }
  }
  if (racing && !hold) { clock += dt; me.lapT += dt; }
  for (const c of cars) {
    if (c === me && racing && !auto) readInput(); else { c.inp.park = 0; steerAI(c, dt); }
    if (hold) { c.inp.gas = c.inp.boost = c.inp.hand = c.inp.park = 0; c.inp.brake = 0; c.inp.steer = 0; }
    const was = Math.floor(c.prog / world.N); drive(c, dt);
    const lap = Math.floor(c.prog / world.N);
    if (racing && lap > was && lap > 0 && c === me && lap > me.lapDone) { me.lapDone = lap; me.best = me.best ? Math.min(me.best, me.lapT) : me.lapT; if (lap < LAPS) { say('Final lap', 1.4); beep(660, .3); me.lapT = 0; } }
    if (racing && !c.finish && c.prog >= world.N * LAPS) { if (c === me) { finish(); } else c.finish = clock; }
  }
  bump();
  if (racing && mode === 'race') { scoreDrift(dt); if (me.off > 55) { recover(me); dropDrift(); say('Back on track', 1.2); } }
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
}
let auto = false;
let prev = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = Math.min(raw, .05); prev = now;
  if (!world || document.body.classList.contains('loading')) return;
  if (mode !== 'pause') {
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n && dt > 0; i++) tick(dt / n);
    for (const c of cars) pose(c);
    film(dt); world.wave.value += dt; if (dust) { emit(dt); dust.step(dt, clock + now / 1000); } else stepPuffs(dt);
    for (const b of world.blocks) { const s = b.boundingSphere; b.visible = fx.detail && Math.hypot(s.center.x - cam.position.x, s.center.z - cam.position.z) < s.radius + 95; } stepFlakes(dt);
    world.sky.position.copy(cam.position); world.sky.material.uniforms.t.value += dt;
    world.sun.target.position.set(me.x, me.y, me.z); world.sun.position.copy(world.sun.target.position).addScaledVector(world.sunDir, 80);
    pmat.uniforms.k.value = renderer.domElement.height / (2 * Math.tan(cam.fov / 114.6)); if (dust) dust.D.k.value = pmat.uniforms.k.value;
    if (mode === 'race') readouts(now); hum();
    // drop resolution on slower phones
    if (raw < .2) { slow += raw; if (++frames === 90) { if (slow / 90 > .042) { if (ratio > 1) { ratio = Math.max(1, ratio * .85); renderer.setPixelRatio(ratio); resize(); } } slow = frames = 0; } }
  }
  scene.updateMatrixWorld(); cam.updateMatrixWorld();
  if (fx.mirror) mirror.draw(scene, cam, world, [...world.lakes, skid, flakes, dust ? dust.pts : puffs, ...world.blocks]);
  if (blur) blur.draw(scene, cam, mode === 'pause' ? 0 : dt, !calm && fx.blur); else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
}
window.rally = { get state() { return { mode, clock, track, cars, me, world, drift, rank: me && rank(me) }; }, tick, autopilot(v) { auto = v; } };
Promise.race([document.fonts?.load('700 20px "Passion One"') ?? 0, new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { load(); requestAnimationFrame(frame); });
}
