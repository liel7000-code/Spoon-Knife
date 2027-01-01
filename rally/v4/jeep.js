// The jeep: a long-nosed tube-frame rock racer on huge tyres. Forward is +z, and the driver's right is -x.
const WHEEL_X = 1.3, WHEEL_Z = 1.85, WHEEL_R = .84;
const WHEELS = [[WHEEL_X, WHEEL_Z], [-WHEEL_X, WHEEL_Z], [WHEEL_X, -WHEEL_Z], [-WHEEL_X, -WHEEL_Z]];

const wheelGeo = (() => {
  const B = '#1d1b20', L = '#242127', D = '#201f26', S = '#85838f';
  const parts = [[new THREE.LatheGeometry([[.5,-.27],[.6,-.32],[.72,-.33],[.785,-.27],[.795,0],[.785,.27],[.72,.33],[.6,.32],[.5,.27]].map(p => new THREE.Vector2(...p)), 32).rotateZ(Math.PI / 2), B]];
  const N = 18;
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const a = (i + (s > 0 ? .5 : 0)) / N * Math.PI * 2;
    parts.push([new THREE.BoxGeometry(.25, .09, .13).rotateY(s * .55).translate(s * .13, .81, 0).rotateX(a), L]);          // centre chevrons
    parts.push([new THREE.BoxGeometry(.12, .1, .17).translate(s * .29, .79, .06).rotateX(a), L]);                           // shoulder lugs
    parts.push([new THREE.BoxGeometry(.05, .2, .09).rotateZ(s * .12).translate(s * .335, .69, .06).rotateX(a), L]);         // side biters
  }
  parts.push([new THREE.CylinderGeometry(.5, .5, .4, 28).rotateZ(Math.PI / 2), D]);
  for (const s of [-1, 1]) {
    parts.push([new THREE.TorusGeometry(.41, .035, 6, 28).rotateY(Math.PI / 2).translate(s * .21, 0, 0), S]);
    for (let i = 0; i < 8; i++) parts.push([new THREE.BoxGeometry(.06, .3, .07).rotateZ(s * .12).translate(s * .22, .25, 0).rotateX(i / 8 * Math.PI * 2), i % 2 ? S : '#4b4953']);
    for (let i = 0; i < 16; i++) parts.push([new THREE.CylinderGeometry(.016, .016, .04, 6).rotateZ(Math.PI / 2).translate(s * .25, .41, 0).rotateX((i + .5) / 16 * Math.PI * 2), '#d8d6e0']);
    parts.push([new THREE.CylinderGeometry(.1, .13, .1, 12).rotateZ(Math.PI / 2).translate(s * .24, 0, 0), '#d8d6e0']);
  }
  return mergeGeo(parts, { [B]: [.95, 0], [L]: [.88, 0], [D]: [.5, .7], [S]: [.3, 1], '#4b4953': [.45, .9], '#d8d6e0': [.15, 1] });
})();
const ringGeo = mergeGeo([-1, 1].map(s => [new THREE.TorusGeometry(.515, .026, 8, 40).rotateY(Math.PI / 2).translate(s * .3, 0, 0), '#ffffff']));

const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff99'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();

// Paint scheme, drawn as seen from each side: left half of the picture is the +x side, right half the -x side.
const Z0 = -2.3, Z1 = 3, Y0 = .9, Y1 = 2.75;
function livery(paint, number) {
  const W = 1024, H = 720, c = document.createElement('canvas'); c.width = W * 2; c.height = H; const g = c.getContext('2d');
  for (const s of [1, -1]) {
    const o = s > 0 ? 0 : W, P = (z, y) => [o + (s > 0 ? Z1 - z : z - Z0) / (Z1 - Z0) * W, (Y1 - y) / (Y1 - Y0) * H];
    const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(p => g.lineTo(...P(...p))); g.fill(); };
    g.save(); g.beginPath(); g.rect(o, 0, W, H); g.clip();
    g.fillStyle = paint; g.fillRect(o, 0, W, H);
    const edge = [[-1.35, 1.02], [-.35, 1.5], [.75, 1.76], [1.5, 1.82], [2.3, 1.68], [3, 1.5]];
    poly([...edge.map(([z, y]) => [z - .05, y + .1]), [3, .9], [-1.5, .9]], '#e9e6e4');
    poly([...edge, [3, .9], [-1.35, .9]], '#33313a');
    for (const k of [0, .24]) poly([[-.98 + k, 1.5], [-.85 + k, 1.5], [-.38 + k, 2.06], [-.51 + k, 2.06]], '#26242c');
    g.strokeStyle = '#0005'; g.lineWidth = 3; // panel joints and rivets
    for (const l of [[[.62, 1], [.62, 2.1]], [[-1.02, 1.2], [-.95, 2.1]], [[1.15, 1.75], [1.25, 2.2]]]) { g.beginPath(); l.forEach(p => g.lineTo(...P(...p))); g.stroke(); }
    g.fillStyle = '#0007'; for (let z = -.9; z < 1.1; z += .16) { g.beginPath(); g.arc(...P(z, 1.99), 3, 0, 7); g.fill(); }
    const [x, y] = P(.12, 1.33); g.fillStyle = '#fff'; g.font = '700 128px "Passion One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(number, x, y, 215);
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(70,50,45,${Math.random() * .16})`; g.beginPath(); g.arc(o + Math.random() * W, H * (.45 + Math.random() * .55), 1 + Math.random() * 5, 0, 7); g.fill(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function makeJeep(paint, number) {
  const body = [], dark = [], V = (x, y, z) => new THREE.Vector3(x, y, z), lean = y => Math.max(0, y - 2) * .24;
  const K = '#25232b', M = '#74717d', A = '#aaa7b4', C = '#dcd9e4';
  const tube = (a, b, r, color = K) => {
    const d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    dark.push([new THREE.CylinderGeometry(r, r, d.length(), 8).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color]);
  };
  const run = (pts, r, c) => { for (let i = 1; i < pts.length; i++) { tube(V(...pts[i-1]), V(...pts[i]), r, c); dark.push([new THREE.SphereGeometry(r, 7, 5).translate(...pts[i]), c || K]); } };
  const box = (w, h, d, x, y, z, c, rx = 0) => dark.push([new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c]);

  // flat painted side panel, leaning in above the door line
  const panel = (s, pts, x, hole) => {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (hole) sh.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .022, bevelSize: .022, bevelSegments: 2 }).rotateY(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + s * (x - lean(p.getY(i)))); g.computeVertexNormals(); body.push([g, s]);
  };
  // curved painted surface through cross sections, built one half at a time
  const skin = (s, rows, nu = 22, nv = 12) => {
    const cols = rows[0].length, smoothRow = []; 
    for (let j = 0; j < cols; j++) smoothRow.push(new THREE.CatmullRomCurve3(rows.map(r => V(...r[j]))).getPoints(nu));
    const P = [], I = [];
    for (let i = 0; i <= nu; i++) for (const q of new THREE.CatmullRomCurve3(smoothRow.map(c => c[i])).getPoints(nv)) P.push(q.x * s, q.y, q.z);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; s > 0 ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); body.push([g, s]);
  };
  // hood and wing section: crowned hood, shallow valley, raised wing, rolled edge
  const nose = (z, top, wing, w, edge) => [[0, top, z], [w * .36, top - .01, z], [w * .58, top - .07, z], [w * .78, wing, z], [w * .95, wing - .05, z], [w, edge, z]];

  for (const s of [1, -1]) {
    skin(s, [nose(.5, 2.12, 2.07, .76, 1.9), nose(1, 2.12, 2.11, .86, 1.93), nose(1.55, 2.07, 2.14, 1, 1.95), nose(2.05, 1.97, 2.07, 1.05, 1.86), nose(2.5, 1.84, 1.91, 1, 1.68), nose(2.82, 1.67, 1.7, .88, 1.5)]);
    panel(s, [[-1.18,1.28],[-.5,1.1],[.5,1.02],[.95,1.22],[1.3,1.95],[.5,2.06],[-1.25,2.0]], .74);                                         // door and lower side
    panel(s, [[-.52,2.62],[-.86,2.6],[-2.15,2.08],[-2.2,1.84],[-1.25,1.9],[-1.15,2.04],[-.62,2.05]], .74, [[-.72,2.5],[-1.5,2.14],[-.8,2.14]]); // fastback buttress with quarter window
    panel(s, [[.02,2.62],[-.12,2.62],[.4,2.03],[.58,2.05]], .74);                                                                             // windscreen pillar
    skin(s, [[[0,2.62,-.9],[.35,2.61,-.9],[.63,2.57,-.9]], [[0,2.69,-.5],[.35,2.68,-.5],[.64,2.63,-.5]], [[0,2.68,-.1],[.35,2.67,-.1],[.64,2.62,-.1]], [[0,2.6,.08],[.35,2.59,.08],[.62,2.55,.08]]], 10, 6); // roof
    skin(s, [[[0,2.1,-1.35],[.4,2.1,-1.35],[.7,2.07,-1.35]], [[0,2.06,-1.8],[.4,2.06,-1.8],[.7,2.03,-1.8]], [[0,2.0,-2.2],[.4,2.0,-2.2],[.68,1.97,-2.2]]], 8, 6); // tail deck

    const X = s * .6, F = s * .5;
    run([[s*.7,2.05,-.55],[s*.6,2.62,-.5]], .04); run([[s*.58,2.58,-.5],[s*.5,1.6,-1.35],[s*.5,1.15,-1.1]], .035);                            // cage
    run([[X,1.02,-1.25],[X,.98,.9],[F,1.15,1.6],[F,1.28,2.55],[F,1.52,2.84]], .06, M);                                                        // main rail, swept up to the nose
    run([[X,1.02,-1.25],[F,1.3,-1.75],[F,1.55,-2.3],[F,1.98,-2.22]], .05); run([[F,1.55,-2.3],[F,1.7,-1.5],[X,1.3,-1.1]], .035); run([[F,1.98,-2.1],[F,1.34,-1.75],[F,1.95,-1.4]], .03); // tail truss
    run([[F,1.9,.95],[F,1.15,1.6],[F,1.85,1.9],[F,1.28,2.5],[F,1.7,2.6]], .035); run([[F,1.62,.95],[F,1.6,2.6]], .035);                         // front truss
    box(.03, .2, 1.9, s * .66, 1.0, -.12, A); for (let i = 0; i < 9; i++) dark.push([new THREE.CylinderGeometry(.045, .045, .05, 10).rotateZ(Math.PI / 2).translate(s * .665, 1.0, -.95 + i * .21), K]); // drilled side plate
    for (const z of [WHEEL_Z, -WHEEL_Z]) {
      const d = Math.sign(z), y = WHEEL_R;
      tube(V(s*.5,.96,z-d*.95), V(s*1.0,y-.12,z-d*.06), .05, M); tube(V(s*.42,1.22,z-d*.8), V(s*.95,y+.2,z), .038, M); tube(V(s*.5,1.02,z+d*.35), V(s*1.0,y-.08,z), .035, M);
      tube(V(s*.9,y+.05,z-d*.12), V(s*.56,1.78,z-d*.3), .045, C); tube(V(s*.8,1.12,z-d*.16), V(s*.56,1.78,z-d*.3), .09, K);                  // coil-over
      for (let i = 0; i < 6; i++) { const t = i / 6; dark.push([new THREE.TorusGeometry(.1, .016, 5, 12).rotateX(Math.PI / 2).rotateZ(-s * .32).translate(s * (.87 - t * .25), .98 + t * .6, z - d * (.13 + t * .13)), '#f0a51c']); }
      tube(V(s*.86,y+.08,z+d*.14), V(s*.5,1.7,z+d*.2), .05, C);
      dark.push([new THREE.CylinderGeometry(.17, .17, .22, 14).rotateZ(Math.PI / 2).translate(s * 1.0, y, z), K]);
    }
    box(.12, .3, .5, s * .3, 1.62, 1.4, A); box(.5, .62, .18, s * .31, 1.6, -.68, '#17161c', -.14); box(.5, .16, .5, s * .31, 1.3, -.42, '#17161c');
    dark.push([new THREE.CylinderGeometry(.06, .07, .9, 10).rotateX(Math.PI / 2 - .12).translate(s * .3, 1.42, -2.02), A]);                   // exhausts
  }
  for (const z of [WHEEL_Z, -WHEEL_Z]) { tube(V(-1, WHEEL_R, z), V(1, WHEEL_R, z), .085, K); dark.push([new THREE.SphereGeometry(.22, 14, 10).translate(.12, WHEEL_R, z), M]); tube(V(.1, WHEEL_R + .05, z), V(.05, 1.12, Math.sign(z) * .5), .04, M); }
  run([[-.5,1.52,2.84],[.5,1.52,2.84]], .05); run([[-.5,1.28,2.55],[.5,1.28,2.55]], .045); run([[-.5,1.55,-2.3],[.5,1.55,-2.3]], .05); run([[-.5,1.98,-2.22],[.5,1.98,-2.22]], .04);
  run([[-.5,1.28,2.5],[.5,1.7,2.6]], .025); run([[-.5,1.55,-2.3],[.5,1.98,-2.22]], .025); run([[-.5,1.98,-2.22],[.5,1.55,-2.3]], .025);
  box(1.2, .05, 2.2, 0, .95, -.1, K); box(.95, .05, .95, 0, 1.13, 2.15, A, -.22); box(1.3, .9, .05, 0, 1.55, .85, K);                          // floor, skid plate, firewall
  box(.7, .5, .75, 0, 1.5, 1.35, '#3a3842'); box(.5, .14, .7, 0, 1.8, 1.35, A); box(.9, .5, .07, 0, 1.55, 2.45, K);                            // engine and radiator
  box(1.3, .2, .3, 0, 2.0, .68, K); dark.push([new THREE.TorusGeometry(.16, .025, 6, 16).rotateX(-.5).translate(.31, 1.9, .3), K]);
  dark.push([new THREE.SphereGeometry(.18, 14, 10).translate(.31, 2.24, -.35), '#f4f1ea'], [new THREE.BoxGeometry(.26, .1, .1).translate(.31, 2.25, -.2), '#17161c'], [new THREE.BoxGeometry(.42, .5, .32).translate(.31, 1.85, -.42), '#d24a2a']);
  dark.push([new THREE.TorusGeometry(.44, .2, 9, 22).rotateX(Math.PI / 2 - .36).translate(0, 2.2, -1.5), '#1b1a20'], [new THREE.CylinderGeometry(.3, .3, .2, 16).rotateX(-.36).translate(0, 2.2, -1.5), K]); // spare
  box(1.36, .25, .12, 0, 2.84, .08, K, -.12); for (const s of [-1, 1]) tube(V(s * .5, 2.6, -.05), V(s * .5, 2.8, .06), .03);                  // light bar

  // painted parts share one texture, mapped straight on from the side
  const P = [], N = [], U = [];
  for (const [geo, s] of body) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i+1], p[i+2]); N.push(n[i], n[i+1], n[i+2]); const t = clamp(s > 0 ? (Z1 - p[i+2]) / (Z1 - Z0) : (p[i+2] - Z0) / (Z1 - Z0), .004, .996); U.push(t * .5 + (s > 0 ? 0 : .5), clamp((p[i+1] - Y0) / (Y1 - Y0), 0, 1)); }
  }
  const shell = new THREE.BufferGeometry(); shell.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); shell.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); shell.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));

  const moving = [], g = new THREE.Group(), hull = new THREE.Group(); g.add(hull);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; hull.add(m); moving.push(m); return m; };
  add(shell, new THREE.MeshPhysicalMaterial({ map: livery(paint, number), roughness: .4, metalness: .2, clearcoat: 1, clearcoatRoughness: .07, side: THREE.DoubleSide }));
  add(mergeGeo(dark, { [K]: [.55, .35], [M]: [.34, .95], [A]: [.38, 1], [C]: [.12, 1], '#f0a51c': [.4, .2], '#3a3842': [.5, .7], '#17161c': [.8, 0], '#f4f1ea': [.15, 0], '#d24a2a': [.9, 0], '#1b1a20': [.92, 0] }), surfaceMat());

  const pane = (pts, glass = []) => { for (let i = 2; i < pts.length; i++) glass.push(...pts[0], ...pts[i-1], ...pts[i]); return glass; }, gl = [];
  const at = (s, z, y, x = .72) => [s * (x - lean(y)), y, z];
  for (const s of [1, -1]) { pane([at(s,.45,2.05), at(s,-.1,2.6), at(s,-.48,2.6), at(s,-.6,2.05)], gl); pane([at(s,-.72,2.5), at(s,-1.5,2.14), at(s,-.8,2.14)], gl); }
  pane([at(1,.56,2.08), at(1,0,2.6), at(-1,0,2.6), at(-1,.56,2.08)], gl);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gl, 3)); gg.computeVertexNormals();
  hull.add(new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: '#15171f', transparent: true, opacity: .84, roughness: .06, metalness: .3, side: THREE.DoubleSide, depthWrite: false })));

  const lit = (color, k) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k }), lamps = [];
  for (let i = 0; i < 6; i++) lamps.push([new THREE.BoxGeometry(.18, .17, .04).rotateX(-.12).translate(-.525 + i * .21, 2.85, .145), '#fff']);
  for (const s of [-1, 1]) lamps.push([new THREE.SphereGeometry(.5, 12, 8).scale(.34, .13, .2).rotateZ(-s * .28).rotateY(s * .35).translate(s * .55, 1.7, 2.76), '#fff']);
  hull.add(new THREE.Mesh(mergeGeo(lamps), lit('#fff3d2', 2.2)));
  hull.add(new THREE.Mesh(mergeGeo([-1, 1].map(s => [new THREE.BoxGeometry(.1, .1, .3).rotateX(.15).translate(s * .9, 1.82, 1.25), '#fff'])), lit('#ffa21a', 2)));
  const tail = new THREE.Mesh(mergeGeo([-1, 1].map(s => [new THREE.BoxGeometry(.3, .09, .05).translate(s * .46, 1.88, -2.25), '#fff'])), lit('#ff2b1c', 1)); hull.add(tail);
  const glow = (x, y, z, s, color, o, k = .6) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); p.position.set(x, y, z); p.scale.set(s, s * k, 1); hull.add(p); return p; };
  for (const x of [-.5, 0, .5]) glow(x, 2.86, .3, 1.5, '#ffe3a8', .5);
  for (const s of [-1, 1]) { glow(s * .55, 1.71, 2.95, 1.2, '#fff0cc', .6); glow(s * .98, 1.82, 1.25, .7, '#ff9a1f', .55, 1); }
  const flames = [-.3, .3].map(x => { const f = glow(x, 1.36, -2.6, 1, '#ff8a2b', 1); f.visible = false; return f; });

  const wm = surfaceMat(), rm = lit(paint, 1.1);
  const wheels = WHEELS.map(([x, z]) => {
    const steer = new THREE.Group(), spin = new THREE.Group(), t = new THREE.Mesh(wheelGeo, wm); t.castShadow = true; moving.push(t);
    spin.add(t, new THREE.Mesh(ringGeo, rm)); steer.add(spin); steer.position.set(x, WHEEL_R, z); g.add(steer); return { steer, spin };
  });
  return { g, moving, hull, wheels, tail, flames };
}
