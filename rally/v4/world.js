// Track definitions and everything that stands still: terrain, sky, ice, scenery.
const SIZE = 640, GRID = 256, CELL = SIZE / GRID, HALF_ROAD = 8;

const THEMES = {
  snow: {
    name: 'Frostbite Lake', grip: 12, drag: .5, top: 44, flat: 0,
    pts: [[0,-200],[110,-205],[195,-150],[200,-50],[130,0],[150,80],[215,150],[150,220],[40,200],[0,120],[-60,60],[-130,110],[-200,170],[-240,80],[-190,-10],[-110,-50],[-150,-130],[-90,-195]],
    lakes: [[205,-100,78],[-238,70,58]], jumps: [.36, .47, .83], depth: -5,
    ground: '#ffffff', ground2: '#dbe4ff', road: '#a3b4dc', rut: '#6f82b8', rock: '#5c5a80',
    skyTop: '#4c3f8f', skyMid: '#b084bd', skyLow: '#ffd0b8', cloud: '#ffe6cf', fog: '#c9a5c6',
    sun: '#ffd2a0', sunDir: [-.55,.42,.5], hemiSky: '#cfd8ff', hemiGround: '#a9bbe6',
    peak: '#f3efff', hill: '#8076ae', puff: '#f4f4ff', fogFar: 620
  },
  desert: {
    name: 'Ember Dunes', grip: 14.5, drag: .55, top: 47, flat: 0,
    pts: [[-60,-210],[60,-215],[180,-190],[230,-100],[160,-40],[60,-70],[0,-10],[70,60],[180,50],[235,130],[170,215],[60,205],[-10,140],[-100,170],[-190,210],[-240,120],[-180,40],[-110,0],[-170,-80],[-230,-140],[-160,-205]],
    lakes: [[172, 53, 36]], jumps: [.1, .3, .63, .9], depth: -.5,
    ground: '#e9a35c', ground2: '#cf7f42', road: '#b0683c', rut: '#85452a', rock: '#9c4a31',
    skyTop: '#2f7f9e', skyMid: '#f0b97c', skyLow: '#ffdf9e', cloud: '#fff0cf', fog: '#efbb85',
    sun: '#ffdd9a', sunDir: [.6,.4,-.45], hemiSky: '#ffe2b5', hemiGround: '#b56a3c',
    peak: '#d9774a', hill: '#a6492f', puff: '#e8ae72', fogFar: 680
  }
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 5) * .15;

// Join small shapes into one mesh, one colour per shape.
function mergeGeo(list, pbr) {
  const P = [], N = [], C = [], S = [], c = new THREE.Color();
  for (const [geo, col] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    c.set(col);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i+1], p[i+2]); N.push(n[i], n[i+1], n[i+2]); C.push(c.r, c.g, c.b);
      if (pbr) S.push(...(pbr[col] || [1, 0]));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (pbr) out.setAttribute('surf', new THREE.Float32BufferAttribute(S, 2));
  return out;
}

// One physically based material whose roughness and metalness come from each vertex.
function surfaceMat(p) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...p });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 surf; varying vec2 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf=surf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSurf;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;');
  };
  m.customProgramCacheKey = () => 'surf'; return m;
}

// Subsurface scattering for snow, ice, sand and cactus: sunlight wraps past the shadow edge,
// picks up the tint of the material, and glows through when the sun is behind it.
const scatterOn = { value: 1 }, mirrorOn = { value: 1 };
function scatterLight(m, tint, wrap, through, glint = 0) {
  const u = { sOn: scatterOn, sTint: { value: new THREE.Color(tint) }, sAmt: { value: new THREE.Vector3(wrap, through, glint) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 sw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsw=instanceMatrix*sw;\n#endif\nvSW=(modelMatrix*sw).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float sOn; uniform vec3 sTint,sAmt; varying vec3 vSW;')
      .replace('#include <opaque_fragment>', `{
        vec3 L=directionalLights[0].direction, V=normalize(vViewPosition); float n=dot(normal,L);
        float soft=max((n+sAmt.x)/(1.+sAmt.x),0.)-max(n,0.);
        float thru=pow(clamp(dot(V,-normalize(L+normal*.35)),0.,1.),3.)*sAmt.y;
        outgoingLight+=directionalLights[0].color*sTint*diffuseColor.rgb*(soft*.45+thru*.45)*sOn;
        float dist=length(vViewPosition);
        if(sAmt.z>0.&&dist<26.){ vec2 q=floor(vSW.xz*22.); vec3 h=fract(sin(vec3(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)),dot(q,vec2(419.2,371.9))))*43758.5);
          vec3 f=normalize(normal+(h*2.-1.)*.7); float g=pow(max(dot(reflect(-L,f),V),0.),60.)*step(.9,h.x); outgoingLight+=directionalLights[0].color*sOn*g*sAmt.z*(1.-dist/26.); }
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'scatter'; return m;
}

function makeSky(T) {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      a: { value: new THREE.Color(T.skyTop) }, b: { value: new THREE.Color(T.skyMid) }, c: { value: new THREE.Color(T.skyLow) },
      k: { value: new THREE.Color(T.cloud) }, s: { value: new THREE.Vector3(...T.sunDir).normalize() }, t: { value: 0 }
    },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c,k,s; uniform float t;
      float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 col=mix(c,b,smoothstep(0.,.22,y)); col=mix(col,a,smoothstep(.15,.75,y));
        float g=max(dot(v,s),0.);
        col+=vec3(1.,.72,.4)*(pow(g,12.)*.28+pow(g,900.)*3.);
        vec2 p=v.xz/(y+.12)*1.5+t*.006;
        float f=n(p)*.5+n(p*2.1)*.27+n(p*4.6)*.15+n(p*9.)*.08;
        float m=smoothstep(.5,.66,f)*smoothstep(.02,.16,y);
        col=mix(col,mix(k*.78,k*1.08,smoothstep(.55,.75,f)),m*.8);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
}

// Repeating normal and roughness maps made from one height pattern: sand ripples or wind-packed snow.
function groundMaps(kind) {
  const n = 256, hgt = new Float32Array(n * n), W = Math.PI * 2 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v;
    if (kind === 'desert') {
      const w = y + 7 * Math.sin(x * W * 2) + 4 * Math.sin(x * W * 5 + 1);
      v = 128 + 75 * Math.sin(w * W * 14) + 18 * Math.sin(x * W * 9 + y * W * 3);
    } else v = 128 + 34 * Math.sin(x * W * 3 + 2 * Math.sin(y * W * 2)) + 30 * Math.sin(y * W * 5 + 2 * Math.sin(x * W * 4)) + 20 * Math.sin((x * 9 + y * 7) * W);
    v += (Math.random() - .5) * 30;
    hgt[y * n + x] = v / 255;
  }
  const at = (x, y) => hgt[(y + n) % n * n + (x + n) % n], tex = f => {
    const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [a, b, c] = f(x, y), i = (y * n + x) * 4; d[i] = a; d[i+1] = b; d[i+2] = c; d[i+3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  };
  const k = kind === 'snow' ? 1.6 : 2.6;
  return [tex((x, y) => { const a = (at(x - 1, y) - at(x + 1, y)) * k, b = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(a, b, 1); return [(a / l * .5 + .5) * 255, (b / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }),
    tex((x, y) => { const q = kind === 'snow' ? .55 + at(x, y) * .5 : .78 + at(x, y) * .25; return [255, clamp(q, 0, 1) * 255, 0]; })];
}

function makeWorld(kind, renderer) {
  const T = THEMES[kind], R = rng(kind === 'snow' ? 11 : 29), group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(T.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  const LEN = curve.getLength(), N = Math.round(LEN / 4);
  curve.arcLengthDivisions = 800; curve.updateArcLengths();
  const path = curve.getSpacedPoints(N).slice(0, N).map(p => ({ x: p.x, z: p.z }));

  const lakeAt = (x, z) => { let m = 0; for (const [a, b, r] of T.lakes) m = Math.max(m, smooth(r, r * .66, Math.hypot(x - a, z - b))); return m; };
  path.forEach((p, i) => {
    const a = path[(i + N - 1) % N], b = path[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z);
    p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l;
    p.h = 2.2 + fbm(p.x * .012 + 40, p.z * .012 + 40) * (kind === 'snow' ? 6 : 11);
    for (const j of T.jumps) { // steep face up, longer slope down
      let d = (i - Math.round(j * N)) * 4; if (d > LEN / 2) d -= LEN;
      if (d > -16 && d < 22) p.h += 2.1 * (d < 0 ? smooth(-16, 0, d) : 1 - smooth(0, 22, d));
    }
  });
  path.forEach((p, i) => { // signed bend, smoothed over a few metres
    const a = path[(i + N - 4) % N], b = path[(i + 4) % N];
    p.bend = Math.asin(clamp(a.dx * b.dz - a.dz * b.dx, -1, 1)) / 32;
  });

  const nearest = (x, z) => { let m = 1e9, k = 0; for (let i = 0; i < N; i++) { const a = x - path[i].x, b = z - path[i].z, d = a * a + b * b; if (d < m) { m = d; k = i; } } return [Math.sqrt(m), k]; };

  // --- terrain heights
  const W = GRID + 1, H = new Float32Array(W * W), D = new Float32Array(W * W);
  const pos = new Float32Array(W * W * 3), uv = new Float32Array(W * W * 2), col = new Float32Array(W * W * 3);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = i * CELL - SIZE / 2, z = j * CELL - SIZE / 2, [d, n] = nearest(x, z);
    const q = path[n], q2 = path[(n + 1) % N], f = clamp(((x - q.x) * q.dx + (z - q.z) * q.dz) / 4, 0, 1);
    const rh = mix(q.h, q2.h, f);
    let hills;
    if (kind === 'snow') hills = fbm(x * .02, z * .02) * 20 - 4;
    else { const r = 1 - Math.abs(noise(x * .018 + z * .006, z * .012) * 2 - 1); hills = r * r * 17 + fbm(x * .03, z * .03) * 5 - 2; }
    const edge = smooth(210, 320, Math.max(Math.abs(x), Math.abs(z)));
    let h = mix(rh, Math.max(rh * .5 + hills, 1), smooth(HALF_ROAD + 2, 46, d)) + edge * 18 * smooth(14, 60, d);
    h += .8 * Math.exp(-((d - HALF_ROAD - 4) ** 2) / 7);
    if (kind === 'desert') for (const [a, b, r] of T.lakes) h = mix(h, .35 + h * .1, smooth(r + 75, r, Math.hypot(x - a, z - b)));
    h = mix(h, T.depth, lakeAt(x, z));
    H[k] = h; D[k] = d;
    pos[k*3] = x; pos[k*3+1] = h; pos[k*3+2] = z; uv[k*2] = i / GRID; uv[k*2+1] = j / GRID;
  }
  const idx = new Uint32Array(GRID * GRID * 6);
  for (let j = 0, o = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    idx.set([a, c, b, b, c, d], o); o += 6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const nor = geo.attributes.normal.array, steep = new THREE.Color(T.rock);
  for (let k = 0; k < W * W; k++) {
    const t = D[k] > 16 ? smooth(.84, .66, nor[k*3+1]) * .75 : 0;
    col[k*3] = mix(1, steep.r, t); col[k*3+1] = mix(1, steep.g, t); col[k*3+2] = mix(1, steep.b, t);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  // --- ground painting, seen from above
  const M = 2048, cv = document.createElement('canvas'); cv.width = cv.height = M;
  const g = cv.getContext('2d'), px = v => (v + SIZE / 2) / SIZE * M;
  g.fillStyle = T.ground; g.fillRect(0, 0, M, M);
  for (let i = 0; i < 900; i++) {
    const x = R() * M, y = R() * M, r = 20 + R() * 90, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, T.ground2 + '55'); q.addColorStop(1, T.ground2 + '00');
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const line = (off, width, color, alpha, dash) => {
    g.beginPath();
    for (let i = 0; i <= N; i++) { const p = path[i % N]; const w = off + Math.sin(i * .21 + off * 3) * .35; g.lineTo(px(p.x - p.dz * w), px(p.z + p.dx * w)); }
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width * M / SIZE; g.setLineDash(dash || []); g.lineJoin = 'round'; g.stroke();
    g.globalAlpha = 1; g.setLineDash([]);
  };
  for (let i = 0; i < 6; i++) line(0, 21 - i * 1.3, T.road, .2);
  line(0, 13, T.road, .5);
  for (let i = 0; i < 16; i++) line(-5.2 + i * .7 + R() * .3, .35 + R() * .5, i % 3 ? T.rut : T.ground, .16 + R() * .24, [40 + R() * 160, 10 + R() * 60]);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
  const [normalMap, roughnessMap] = groundMaps(kind);
  const ground = new THREE.Mesh(geo, scatterLight(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: 0, normalMap, roughnessMap, envMapIntensity: .35 }), kind === 'snow' ? '#8fb4ff' : '#ff8a4a', kind === 'snow' ? .6 : .3, kind === 'snow' ? 1 : .35, kind === 'snow' ? 2.2 : 0));
  ground.receiveShadow = true; group.add(ground);

  const ice = kind === 'snow', water = !ice;
  const mirror = { value: new THREE.Matrix4() }, mirrorTex = { value: null }, wave = { value: 0 }, lakes = [];
  const distAt = (x, z) => D[clamp(Math.round((z + SIZE / 2) / CELL), 0, GRID) * W + clamp(Math.round((x + SIZE / 2) / CELL), 0, GRID)];
  const height = (x, z) => {
    const a = clamp((x + SIZE / 2) / CELL, 0, GRID - .001), b = clamp((z + SIZE / 2) / CELL, 0, GRID - .001);
    const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * W + i;
    const h = u + v < 1 ? H[k] + (H[k+1] - H[k]) * u + (H[k+W] - H[k]) * v
      : H[k+W+1] + (H[k+W] - H[k+W+1]) * (1 - u) + (H[k+1] - H[k+W+1]) * (1 - v);
    return ice && h < 0 ? 0 : h;
  };

  {
    const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d');
    q.fillStyle = ice ? '#6fa3d4' : '#3f8f8c'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < (ice ? 46 : 0); i++) {
      let x = R() * 512, y = R() * 512, a = R() * 7; q.beginPath(); q.moveTo(x, y);
      for (let s = 0; s < 9; s++) { a += (R() - .5) * 1.1; x += Math.cos(a) * 24; y += Math.sin(a) * 24; q.lineTo(x, y); }
      q.strokeStyle = `rgba(240,250,255,${.15 + R() * .5})`; q.lineWidth = .6 + R() * 1.8; q.stroke();
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4, 4); tx.anisotropy = 8;
    // the surface samples the planar reflection: more at a glancing angle, bent by cracks or ripples
    const mat = new THREE.MeshStandardMaterial({ map: tx, transparent: true, opacity: ice ? .74 : .42, roughness: ice ? .14 : .06, envMapIntensity: .25 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { mirror, mirrorTex, wave, mirrorOn });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirror; varying vec4 vM; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vM=mirror*vec4(vW,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mirrorTex; uniform float wave,mirrorOn; varying vec4 vM; varying vec3 vW;')
        .replace('#include <opaque_fragment>', `{
          float c=clamp(dot(normal,normalize(vViewPosition)),0.,1.), F=mix(${ice ? '.3,.92' : '.22,.95'},pow(1.-c,3.))*mirrorOn;
          vec2 b=${ice ? '(diffuseColor.rg-.5)*.02' : 'vec2(sin(vW.x*1.7+vW.z*.9+wave*2.1)+sin(vW.z*3.1-wave*2.7),sin(vW.z*1.9-vW.x*.7+wave*1.8))*.006'};
          vec2 q=vM.xy/vM.w+b; vec3 r=texture2D(mirrorTex,q).rgb*.5+(texture2D(mirrorTex,q+vec2(.0016,.001)).rgb+texture2D(mirrorTex,q-vec2(.0016,-.001)).rgb)*.25;
          outgoingLight=mix(outgoingLight,r${ice ? '*vec3(.93,.97,1.)' : ''},F); diffuseColor.a=mix(diffuseColor.a,1.,F);
        }
        #include <opaque_fragment>`);
    };
    for (const [x, z, r] of T.lakes) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r + 6, 48).rotateX(-Math.PI / 2), mat);
      m.position.set(x, 0, z); m.receiveShadow = true; group.add(m); lakes.push(m);
    }
  }

  // --- far ridges
  for (const [rad, hgt, fade, seed] of [[560, kind === 'snow' ? 120 : 75, .35, 3], [700, kind === 'snow' ? 190 : 120, .62, 8]]) {
    const P = [], C = [], I = [], S = 180, rows = 6, lo = new THREE.Color(T.hill), hi = new THREE.Color(T.peak), fg = new THREE.Color(T.fog), c = new THREE.Color();
    for (let i = 0; i <= S; i++) for (let r = 0; r < rows; r++) {
      const a = i / S * Math.PI * 2, t = r / (rows - 1), cx = Math.cos(a) * 5 + seed * 9, cz = Math.sin(a) * 5;
      let e = fbm(cx, cz);
      if (kind === 'desert') e = .25 + Math.round(smooth(.38, .62, e) * 3) / 3 * .75; else e = .25 + e * .9 + (noise(cx * 7, cz * 7) - .5) * .35;
      const jag = (hash(i, r + seed) - .5) * (r ? 16 : 0), rr = rad + t * (kind === 'snow' ? 70 : 22) + jag;
      P.push(Math.cos(a) * rr, -12 + hgt * e * t, Math.sin(a) * rr);
      c.copy(lo).lerp(hi, kind === 'snow' ? smooth(.3, .75, t + (hash(i, r) - .5) * .4) : (r % 2) * .55 + .1).lerp(fg, fade); C.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < S; i++) for (let r = 0; r < rows - 1; r++) { const a = i * rows + r, b = a + rows; I.push(a, a + 1, b, b, a + 1, b + 1); }
    let m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); m.setIndex(I);
    m = m.toNonIndexed(); m.computeVertexNormals();
    group.add(new THREE.Mesh(m, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  }

  // --- scenery
  const solids = [], mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const blocks = [];
  // GPU instancing: each block of the map draws all copies of a shape in one call, and blocks out of view are skipped
  const scatter = (geos, count, minD, rMin, rMax, solid, sink = .2, o = {}) => {
    geos = [].concat(geos); const mat = o.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, envMapIntensity: .4 }), B = o.blocks || 3, bins = new Map();
    let n = 0;
    for (let tries = 0; n < count && tries < count * 12; tries++) {
      const [x, z] = o.at ? o.at() : [(R() - .5) * 600, (R() - .5) * 600], d = distAt(x, z);
      if (d < minD || lakeAt(x, z) > 0 || d > 60 && R() < .45 || o.maxD && d > o.maxD) continue;
      const s = mix(rMin, rMax, R() ** 1.5);
      quat.setFromAxisAngle(UP, R() * 7);
      n++; const key = Math.floor((x / 600 + .5) * B) + Math.floor((z / 600 + .5) * B) * B + B * B * Math.floor(R() * geos.length);
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) - sink * s, z), o.tilt ? quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - .5) * o.tilt, 0, (R() - .5) * o.tilt))) : quat, new THREE.Vector3(s, s * (.85 + R() * .35), s)));
      if (solid) solids.push({ x, z, r: solid * s });
    }
    for (const [key, list] of bins) {
      const m = new THREE.InstancedMesh(geos[Math.floor(key / (B * B))], mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q));
      m.computeBoundingSphere(); m.castShadow = !o.small; m.receiveShadow = true; group.add(m); if (o.small) blocks.push(m);
    }
  };
  const rock = (r, seed) => {
    const q = new THREE.IcosahedronGeometry(r, 1), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + hash(Math.round(x * 9) + seed, Math.round(y * 9 + z * 31)) * .5; p.setXYZ(i, x * k, y * k * .75, z * k); }
    q.computeVertexNormals(); return q;
  };
  const cone = (r, h, y, s = 7) => new THREE.ConeGeometry(r, h, s).translate(0, y, 0), cyl = (a, b, h, x, y, z = 0) => new THREE.CylinderGeometry(a, b, h, 8).translate(x, y, z);
  if (kind === 'snow') {
    // procedural pines: ragged skirts of branches, each carrying its own snow
    const skirt = (r, h, y, sd, lift) => {
      const g = new THREE.ConeGeometry(r, h, 14, 1, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = Math.round((Math.atan2(p.getZ(i), p.getX(i)) + 7) / (Math.PI / 7)) % 14, e = (k % 2 ? .66 : 1) * (.84 + hash(k, sd) * .34); p.setXYZ(i, p.getX(i) * e, p.getY(i) - (k % 2 ? 0 : .22) + lift * hash(k, sd + 3), p.getZ(i) * e); }
      g.computeVertexNormals(); return g.rotateY(sd).translate(0, y, 0);
    };
    const pine = sd => { const q = [[cyl(.13, .28, 2, 0, 1), '#4b3547']], n = 5 + sd % 3; for (let i = 0; i < n; i++) { const t = i / n, r = 2.05 * (1 - t * .84) * (.9 + hash(i, sd) * .2), y = 1.9 + i * 5.6 / n; q.push([skirt(r, 1.75, y, sd * 9 + i, 0), i % 2 ? '#2b4656' : '#33505f'], [skirt(r * .84, 1.25, y + .36, sd * 9 + i, .12), '#f1f4ff']); } return mergeGeo(q); };
    const soft = (c, w, t, g) => scatterLight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true, envMapIntensity: .4, side: THREE.DoubleSide }), c, w, t, g);
    scatter([pine(1), pine(2), pine(3)], 620, 16, .75, 1.9, .55, .2, { mat: soft('#8fb4ff', .5, 1.4) });
    // ice crystals around the lake shores
    const shard = sd => mergeGeo(Array.from({ length: 6 }, (_, i) => { const h = .8 + hash(i, sd) * 2, r = .16 + hash(i + 3, sd) * .2, a = i * 1.1 + sd; return [new THREE.CylinderGeometry(r, r * 1.15, h, 6).translate(0, h / 2, 0), new THREE.ConeGeometry(r, r * 2.2, 6).translate(0, h + r * 1.1, 0)].map(g => [g.rotateZ(.15 + hash(i, sd + 7) * .5).rotateY(a), i % 2 ? '#a9ddff' : '#7fc3f2']); }).flat());
    scatter([shard(1), shard(4)], 90, 12, .7, 1.7, .5, .15, { at: () => { const [x, z, r] = T.lakes[R() < .6 ? 0 : 1], a = R() * 7, k = r + 1 + R() * 16; return [x + Math.cos(a) * k, z + Math.sin(a) * k]; }, mat: scatterLight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, flatShading: true, envMapIntensity: 1.3 }), '#5fd0ff', .9, 3.2) });
    scatter([rock(.5, 3), rock(.45, 8)].map(g => mergeGeo([[g, '#f4f7ff']])), 5200, 9.4, .12, .75, 0, .1, { small: 1, blocks: 7, maxD: 52, mat: soft('#8fb4ff', .6, 1, 1.5) });
    scatter(mergeGeo([[rock(1.1, 2), '#6a668c'], [rock(.95, 5).scale(1, .6, 1).translate(0, .45, 0), '#f1f1ff']]), 90, 15, .6, 2.6, .9);
  } else {
    const arm = (s, y, h) => [[new THREE.CylinderGeometry(.24, .24, .9, 8).rotateZ(Math.PI / 2).translate(s * .55, y, 0), '#4f7a49'], [cyl(.22, .24, h, s * .95, y + h / 2), '#5a8a50'], [new THREE.SphereGeometry(.22, 8, 5).translate(s * .95, y + h, 0), '#5a8a50']];
    const flesh = scatterLight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, envMapIntensity: .4 }), '#b8ff5a', .45, 2.4);
    scatter(mergeGeo([[cyl(.34, .4, 4, 0, 2), '#557f4b'], [new THREE.SphereGeometry(.34, 8, 5).translate(0, 4, 0), '#64945a'], ...arm(1, 1.7, 1.4), ...arm(-1, 2.3, 1)]), 170, 15, .8, 1.7, .5, .2, { mat: flesh });
    scatter(mergeGeo([[rock(1.1, 2), '#b2593a'], [rock(.9, 7).translate(.9, -.2, .4), '#95452f']]), 260, 15, .5, 3.4, 1);
    const butte = [[new THREE.CylinderGeometry(4.6, 7, 4, 9).translate(0, 1.5, 0), '#a34d31'], [new THREE.CylinderGeometry(4, 4.4, 5, 9).translate(0, 6, 0), '#c9673f'], [new THREE.CylinderGeometry(3.7, 4.1, 2.4, 9).translate(0, 9.6, 0), '#96432c'], [new THREE.CylinderGeometry(3.4, 3.8, 2.6, 9).translate(0, 12, 0), '#d67a4c']];
    scatter(mergeGeo(butte), 34, 30, .8, 2.3, 6);
    const tuft = []; for (let i = 0; i < 7; i++) tuft.push([new THREE.ConeGeometry(.07, .9, 4).translate(0, .45, 0).rotateZ((i - 3) * .24).rotateY(i * 2.3), i % 2 ? '#b79a4c' : '#8f8143']);
    scatter(mergeGeo(tuft), 1500, 10.5, .6, 1.6, 0, 0, { small: 1, blocks: 7, maxD: 70 });
    scatter([rock(.4, 3), rock(.4, 9)].map((g, i) => mergeGeo([[g, i ? '#b06a42' : '#8f4c33']])), 5200, 9.2, .1, .8, 0, .1, { small: 1, blocks: 7, maxD: 52 });
    // procedural rock arches over the road
    for (const f of [.2, .76]) {
      const p = path[Math.round(f * N)], g = new THREE.TorusGeometry(14, 3.1, 9, 26, Math.PI), v = g.attributes.position, P = [], top = new THREE.Color('#dd8453'), low = new THREE.Color('#9a4730'), c = new THREE.Color();
      for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), a = Math.atan2(y, x), k = 1 + (noise(x * .35 + 50 + f * 90, z * .5 + y * .3 + 50) - .5) * .5, cx = Math.cos(a) * 14, cy = Math.sin(a) * 14, w = k * (1.35 - Math.sin(a) * .45); v.setXYZ(i, cx + (x - cx) * w, (cy + (y - cy) * w) * .92 - 1.5, z * w); c.copy(low).lerp(top, clamp(Math.sin(y * 1.1) * .35 + y / 22, 0, 1)); P.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, envMapIntensity: .4 }));
      m.position.set(p.x, p.h, p.z); m.rotation.y = Math.atan2(p.dx, p.dz); m.castShadow = m.receiveShadow = true; group.add(m);
      for (const s of [-14.5, 14.5]) solids.push({ x: p.x - p.dz * s, z: p.z + p.dx * s, r: 3.6 });
    }
  }

  // --- marker stakes, corner boards, start gate
  const stakes = []; path.forEach((p, i) => { if (i % 5 === 0) for (const s of [-1, 1]) stakes.push([p.x - p.dz * s * 10.5, p.z + p.dx * s * 10.5]); });
  const stake = new THREE.InstancedMesh(mergeGeo([[cyl(.05, .05, 1.3, 0, .65), '#f5f2ea'], [cyl(.07, .07, .4, 0, 1.3), '#ff5a2b']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), stakes.length);
  stakes.forEach(([x, z], i) => stake.setMatrixAt(i, mat4.makeTranslation(x, height(x, z), z))); stake.frustumCulled = false; group.add(stake);

  const sign = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 }); };
  const arrow = dir => sign(256, 128, (q, w, h) => { q.fillStyle = '#ffc51f'; q.fillRect(0, 0, w, h); q.strokeStyle = '#21160a'; q.lineWidth = 20; for (const x of [50, 128, 206]) { q.beginPath(); q.moveTo(x - 18 * dir, 24); q.lineTo(x + 18 * dir, 64); q.lineTo(x - 18 * dir, 104); q.stroke(); } });
  const boards = { '1': arrow(1), '-1': arrow(-1) };
  for (let i = 0, last = -30; i < N; i++) {
    const p = path[i], b = Math.abs(p.bend);
    if (b < .017 || i - last < 9 || b < Math.abs(path[(i + 1) % N].bend) && i - last < 14) continue;
    last = i;
    // bend > 0 turns toward the driver's right, so the board stands on the left
    const turn = Math.sign(p.bend), x = p.x + p.dz * turn * 13, z = p.z - p.dx * turn * 13;
    if (lakeAt(x, z) > .2) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), boards[turn]); m.position.set(x, height(x, z) + 1.9, z);
    const q = path[(i + N - 8) % N]; m.lookAt(q.x, m.position.y, q.z); m.castShadow = true; group.add(m);
  }
  const s = path[0], gate = new THREE.Group(); gate.position.set(s.x, s.h, s.z); gate.rotation.y = Math.atan2(s.dx, s.dz);
  const post = []; for (const x of [-10.5, 10.5]) { post.push([cyl(.28, .36, 7.6, x, 3.8), '#2a2338']); post.push([new THREE.BoxGeometry(1.6, 2.4, 1.6).translate(x, .6, 0), '#ff5a2b']); }
  const posts = new THREE.Mesh(mergeGeo(post), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); posts.castShadow = true; gate.add(posts);
  const banner = sign(1024, 110, (q, w, h) => { q.fillStyle = '#ffc51f'; q.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { q.fillStyle = (i + (i >> 5)) % 2 ? '#21160a' : '#fff'; for (const e of [0, 1]) q.fillRect((i % 8) * 20 + e * (w - 160), (i >> 3) * 14, 20, 14); } q.fillStyle = '#21160a'; q.font = '700 84px "Passion One","Arial Black",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(T.name, w / 2, h / 2 + 4); });
  for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(21, 2.25), banner.clone()); m.material.side = THREE.FrontSide; m.position.y = 6.9; m.rotation.y = r; gate.add(m); }
  group.add(gate);
  for (const x of [-10.5, 10.5]) solids.push({ x: s.x - s.dz * x, z: s.z + s.dx * x, r: 1 });

  // --- light
  const sunDir = new THREE.Vector3(...T.sunDir).normalize();
  const sun = new THREE.DirectionalLight(T.sun, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .05;
  group.add(sun, sun.target, new THREE.HemisphereLight(T.hemiSky, T.hemiGround, kind === 'snow' ? 1.9 : 1.25));
  const sky = makeSky(T); group.add(sky);
  const envScene = new THREE.Scene(); envScene.add(makeSky(T));
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(envScene, 0, 1, 2000).texture; pm.dispose();

  const heights = new THREE.DataTexture(H, W, W, THREE.RedFormat, THREE.FloatType); heights.needsUpdate = true;
  return { ground, heights, mirror, mirrorTex, wave, lakes, blocks, water, kind, T, group, path, N, LEN, height, solids, sun, sunDir, sky, env, ice,
    dispose() { group.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.roughnessMap?.dispose(); o.material.dispose(); } }); env.dispose(); heights.dispose(); } };
}
