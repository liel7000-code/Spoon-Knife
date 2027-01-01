// The jeep: a tube-framed rock racer. Forward is +z, and the driver's right is -x.
const WHEELS = [[1.08, 1.5], [-1.08, 1.5], [1.08, -1.5], [-1.08, -1.5]], WHEEL_R = .64;

const wheelGeo = (() => {
  const tyre = new THREE.LatheGeometry([[.36,-.25],[.56,-.27],[.63,-.2],[.64,0],[.63,.2],[.56,.27],[.36,.25]].map(p => new THREE.Vector2(...p)), 22).rotateZ(Math.PI / 2);
  const parts = [[tyre, '#1b1a20']];
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) parts.push([new THREE.BoxGeometry(.22, .1, .11).rotateY(s * .35).translate(s * .15, .63, 0).rotateX((i + (s > 0 ? .5 : 0)) / 20 * Math.PI * 2), '#131217']);
  parts.push([new THREE.CylinderGeometry(.37, .37, .3, 18).rotateZ(Math.PI / 2), '#2c2a33']);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) parts.push([new THREE.BoxGeometry(.05, .3, .09).translate(s * .18, .18, 0).rotateX(i / 6 * Math.PI * 2), '#8d8b99']);
  for (const s of [-1, 1]) parts.push([new THREE.CylinderGeometry(.09, .09, .06, 10).rotateZ(Math.PI / 2).translate(s * .2, 0, 0), '#d8d6e0']);
  return mergeGeo(parts, { '#1b1a20': [.92, 0], '#131217': [.85, 0], '#2c2a33': [.45, .8], '#8d8b99': [.28, 1], '#d8d6e0': [.15, 1] });
})();
const ringGeo = mergeGeo([-1, 1].map(s => [new THREE.TorusGeometry(.385, .03, 6, 26).rotateY(Math.PI / 2).translate(s * .245, 0, 0), '#ffffff']));

const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff99'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();

function makeJeep(paint, number) {
  const body = [], dark = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const block = (list, pts, w, color, x = 0) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    list.push([new THREE.ExtrudeGeometry(s, { depth: w - .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .035, bevelSegments: 2, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(x + w / 2 - .04, 0, 0), color]);
  };
  const tube = (a, b, r, color, list = dark) => {
    const d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    list.push([new THREE.CylinderGeometry(r, r, d.length(), 7).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color]);
  };
  const box = (list, w, h, d, x, y, z, c, rx = 0) => list.push([new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c]);
  const shade = new THREE.Color(paint).multiplyScalar(.5), K = '#26242d', M = '#77747f';

  block(dark, [[-1.5,.82],[-1.15,.58],[1.05,.58],[1.55,.85],[1.3,1.05],[-1.45,1.05]], 1.24, K);
  block(body, [[.5,1],[1.95,.88],[2.25,.93],[2.2,1.06],[1.6,1.27],[.62,1.42]], 1.06, paint);           // hood
  block(body, [[-1.02,.84],[.42,.76],[.74,1.04],[.66,1.4],[-.2,1.34],[-1.1,1.36]], 1.44, paint);        // doors
  block(body, [[-2.15,1.3],[-1.05,1.02],[-.95,1.46],[-2.15,1.5]], 1.22, paint);                          // tail
  block(body, [[-.85,1.97],[.22,2.01],[.36,1.96],[.22,2.07],[-.8,2.05]], 1.2, paint);                    // roof
  block(dark, [[.95,1.37],[1.5,1.27],[1.45,1.35],[1,1.44]], .5, K);                                      // hood scoop
  for (const s of [-1, 1]) {
    block(body, [[.72,1.3],[1.05,1.44],[1.6,1.44],[2.1,1.26],[2.32,1],[2.24,.98],[2,1.17],[1.55,1.33],[1.1,1.33],[.75,1.2]], .42, paint, s * .76); // wings
    block(body, [[-2.2,1.28],[-1.9,1.43],[-1.2,1.43],[-.9,1.28],[-.95,1.2],[-1.25,1.33],[-1.85,1.33]], .36, shade, s * .76);
    const a = s * .66, b = s * .57;
    tube(V(a, 1.38, .72), V(b, 2, .24), .045, paint, body); tube(V(b, 2, .24), V(b, 2, -.82), .045, paint, body);
    tube(V(b, 2, -.82), V(a, 1.34, -.98), .045, paint, body); tube(V(b, 2, -.82), V(s * .52, 1.48, -2.05), .045, paint, body);
    tube(V(a, 1.36, -.25), V(b, 2, -.3), .035, K); tube(V(b, 1.75, -1.3), V(a, 1.36, -1.6), .03, K);
    tube(V(s * .7, .58, 1), V(s * .7, .58, -1.05), .07, M);                                              // rock slider
    for (const z of [1.5, -1.5]) {
      tube(V(s * .4, .68, z - .5 * Math.sign(z)), V(s * .98, .64, z), .045, M); tube(V(s * .42, .88, z), V(s * .98, .74, z), .035, M);
      tube(V(s * .84, .66, z), V(s * .52, 1.32, z - .18 * Math.sign(z)), .075, '#d9d6e2'); tube(V(s * .8, .74, z), V(s * .6, 1.14, z - .12 * Math.sign(z)), .11, '#ff5a2b');
    }
    tube(V(s * .5, .7, 1.95), V(s * .5, .98, 2.34), .04, K); tube(V(s * .48, .95, -2.05), V(s * .48, 1.3, -2.25), .04, K);
  }
  tube(V(-.55, .98, 2.34), V(.55, .98, 2.34), .05, K); tube(V(-.5, .7, 1.95), V(.5, .7, 1.95), .05, K); tube(V(-.55, .95, -2.2), V(.55, .95, -2.2), .05, K);
  tube(V(.57, 2, -.82), V(-.57, 2, -.82), .045, paint, body); tube(V(-.95, .64, 1.5), V(.95, .64, 1.5), .07, K); tube(V(-.95, .64, -1.5), V(.95, .64, -1.5), .08, K);
  box(dark, .9, .1, .8, 0, .62, 1.85, '#a9a6b4', -.35);                                                  // skid plate
  box(dark, 1.3, .17, .13, 0, 2.17, .3, K);
  box(dark, .5, .6, .16, .28, 1.5, -.62, '#17161c', -.15); box(dark, .5, .6, .16, -.28, 1.5, -.62, '#17161c', -.15);
  dark.push([new THREE.SphereGeometry(.17, 12, 9).translate(.28, 1.72, -.35), '#f4f1ea'], [new THREE.BoxGeometry(.24, .09, .1).translate(.28, 1.72, -.22), '#17161c'], [new THREE.BoxGeometry(.4, .45, .3).translate(.28, 1.36, -.4), '#d24a2a']);
  dark.push([new THREE.TorusGeometry(.34, .15, 8, 18).rotateX(Math.PI / 2).translate(0, 1.66, -1.75), '#1b1a20']);

  const moving = [], g = new THREE.Group(), hull = new THREE.Group(); g.add(hull);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; hull.add(m); moving.push(m); return m; };
  add(mergeGeo(body), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, metalness: .25, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }));
  add(mergeGeo(dark, { [K]: [.55, .3], [M]: [.3, .95], '#a9a6b4': [.38, 1], '#d9d6e2': [.12, 1], '#ff5a2b': [.35, .1], '#17161c': [.8, 0], '#f4f1ea': [.15, 0], '#d24a2a': [.9, 0], '#1b1a20': [.92, 0] }), surfaceMat({ envMapIntensity: 1 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.12, .78), new THREE.MeshStandardMaterial({ color: '#2b3550', transparent: true, opacity: .45, roughness: .08, side: THREE.DoubleSide })); glass.position.set(0, 1.69, .48); glass.rotation.x = -.66; hull.add(glass);

  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d');
  q.fillStyle = '#26242d'; q.beginPath(); q.moveTo(0, 96); q.lineTo(34, 0); q.lineTo(256, 0); q.lineTo(222, 96); q.fill();
  q.fillStyle = '#fff'; q.font = '700 92px "Passion One","Arial Black",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(number, 128, 52);
  const dt = new THREE.CanvasTexture(c); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 4;
  const decal = new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.12, .42), decal); m.position.set(s * .735, 1.09, -.22); m.rotation.y = s * Math.PI / 2; hull.add(m); }

  const lit = (color, k) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k });
  const lamps = []; for (let i = 0; i < 6; i++) lamps.push([new THREE.BoxGeometry(.17, .11, .04).translate(-.5 + i * .2, 2.17, .375), '#fff']);
  for (const s of [-1, 1]) lamps.push([new THREE.BoxGeometry(.26, .1, .05).rotateX(-.3).translate(s * .36, 1.0, 2.27), '#fff']);
  hull.add(new THREE.Mesh(mergeGeo(lamps), lit('#fff3cf', 1.6)));
  const tail = new THREE.Mesh(mergeGeo([-1, 1].map(s => [new THREE.BoxGeometry(.22, .1, .05).translate(s * .44, 1.4, -2.2), '#fff'])), lit('#ff2b1c', 1)); hull.add(tail);
  const glow = (x, y, z, s, color, o) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); p.position.set(x, y, z); p.scale.set(s, s * .6, 1); hull.add(p); return p; };
  for (const x of [-.4, 0, .4]) glow(x, 2.17, .5, 1.1, '#ffe2a0', .5);
  glow(.36, 1, 2.4, .9, '#fff0cc', .5); glow(-.36, 1, 2.4, .9, '#fff0cc', .5);
  const flames = [-.25, .25].map(x => { const f = glow(x, .95, -2.5, 1, '#ff8a2b', 1); f.visible = false; return f; });

  const wm = surfaceMat(), rm = lit(paint, .55);
  const wheels = WHEELS.map(([x, z]) => {
    const steer = new THREE.Group(), spin = new THREE.Group(), t = new THREE.Mesh(wheelGeo, wm); t.castShadow = true; moving.push(t);
    spin.add(t, new THREE.Mesh(ringGeo, rm)); steer.add(spin); steer.position.set(x, WHEEL_R, z); g.add(steer); return { steer, spin };
  });
  return { g, moving, hull, wheels, tail, flames };
}
