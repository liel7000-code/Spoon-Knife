// Rendering effects: GPU particle simulation, planar reflections and per-object motion blur.
const fullQuad = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
  const m = new THREE.Mesh(g), s = new THREE.Scene(), c = new THREE.Camera(); m.frustumCulled = false; s.add(m);
  return (r, mat, target) => { m.material = mat; r.setRenderTarget(target); r.render(s, c); };
})();
const QUAD_V = 'void main(){ gl_Position=vec4(position.xy,0.,1.); }';

function canRender(renderer, type) { // phones differ in which float targets they can draw to
  const gl = renderer.getContext(); if (!renderer.capabilities.isWebGL2) return false;
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const t = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  renderer.setRenderTarget(t); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; renderer.setRenderTarget(null); t.dispose(); return ok;
}

// --- particles: position and velocity live in textures and are stepped by shaders
function makeParticles(renderer, n = 112) {
  const rt = () => new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  let pos = [rt(), rt()], vel = [rt(), rt()];
  const ep = [], ev = [], wet = new Float32Array(8); for (let i = 0; i < 8; i++) { ep.push(new THREE.Vector4()); ev.push(new THREE.Vector4()); }
  const U = { tp: { value: null }, tv: { value: null }, th: { value: null }, ep: { value: ep }, ev: { value: ev }, dt: { value: 0 }, time: { value: 0 }, wind: { value: new THREE.Vector3() } };
  const head = `precision highp float; precision highp sampler2D; uniform sampler2D tp,tv,th; uniform vec4 ep[8],ev[8]; uniform float dt,time; uniform vec3 wind;
    float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float H(ivec2 i){ return texelFetch(th,clamp(i,ivec2(0),ivec2(${GRID})),0).r; }
    float ground(vec2 p){ vec2 a=(p+${SIZE / 2}.)/${CELL.toFixed(3)}; ivec2 i=ivec2(floor(a)); vec2 f=a-vec2(i);
      return max(mix(mix(H(i),H(i+ivec2(1,0)),f.x),mix(H(i+ivec2(0,1)),H(i+ivec2(1,1)),f.x),f.y),0.); }
    void main(){ ivec2 id=ivec2(gl_FragCoord.xy); vec2 s=vec2(id); int e=(id.x+id.y*${n})%8;
      vec4 P=texelFetch(tp,id,0),V=texelFetch(tv,id,0); float k=fract(time)*91.7;
      bool born=P.w<=0.&&h1(s+k)<ep[e].w*dt, grain=h1(s*1.7+3.)<.4; vec3 r=vec3(h1(s+k+11.),h1(s+k+23.),h1(s+k+37.))*2.-1.;`;
  const sim = body => new THREE.ShaderMaterial({ uniforms: U, vertexShader: QUAD_V, fragmentShader: head + body + '}', depthTest: false, depthWrite: false });
  const pm = sim(`
    if(born){ gl_FragColor=vec4(ep[e].xyz+r*vec3(.3,.15,.3)+ev[e].xyz*dt*h1(s+k+5.),1.); return; }
    if(P.w<=0.){ gl_FragColor=vec4(P.xyz,0.); return; }
    vec3 p=P.xyz+V.xyz*dt; p.y=max(p.y,ground(p.xz)+.03);
    gl_FragColor=vec4(p,max(P.w-dt/(.7+h1(s+7.)*(grain?.5:1.1)),0.));`);
  const vm = sim(`
    if(born){ float sp=ev[e].w; gl_FragColor=vec4(ev[e].xyz+r*sp+vec3(0.,(grain?1.7:.7)*sp*h1(s+k+51.),0.),clamp(ep[e].w*.22,.25,1.)); return; }
    vec3 v=V.xyz,q=P.xyz*.55+time*.5;
    vec3 swirl=vec3(sin(q.y*1.9+q.z),sin(q.z*1.7+q.x)*.5,sin(q.x*1.8+q.y));
    if(grain){ v.y-=15.*dt; v*=exp(-.35*dt); }
    else { v=mix(wind,v,exp(-2.1*dt)); v+=swirl*3.2*dt; v.y-=.9*dt; }
    if(P.y<ground(P.xz)+.06&&v.y<0.){ v.y*=-.28; v.xz*=.72; }
    gl_FragColor=vec4(v,V.w);`);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  const D = { tp: U.tp, tv: U.tv, k: { value: 500 }, c: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, wet: { value: wet } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: D,
    vertexShader: `precision highp sampler2D; uniform sampler2D tp,tv; uniform float k,wet[8]; varying vec2 v; varying float w;
      float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ ivec2 id=ivec2(gl_VertexID%${n},gl_VertexID/${n}); vec4 P=texelFetch(tp,id,0),V=texelFetch(tv,id,0); vec2 s=vec2(id);
        bool g=h1(s*1.7+3.)<.4; float a=1.-P.w; w=wet[gl_VertexID%8]; vec4 m=viewMatrix*vec4(P.xyz,1.);
        float z=g?.05+.09*h1(s+2.):(.35+h1(s+2.)*.5)*(1.+a*3.2)*(.55+V.w*.7);
        v=vec2(g?min(P.w*3.,.95):P.w*min(a*9.+.2,1.)*(.12+.3*V.w),g?1.:0.);
        gl_PointSize=clamp(z*k/max(-m.z,.4),1.,k*.45); v.x*=smoothstep(.6,3.,-m.z)*(g?1.:1.-w*.72);
        gl_Position=P.w>0.?projectionMatrix*m:vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform vec3 c,sun; varying vec2 v; varying float w; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard;
      vec3 col=mix(c,vec3(.72,.86,.9),w); col=mix(col*.8,col+sun*.1,clamp(.6-q.y*.5,0.,1.));
      gl_FragColor=vec4(col,v.x*mix(smoothstep(1.,.05,d),step(d,.85),v.y)); }` }));
  pts.frustumCulled = false; pts.renderOrder = 5;
  let clear = true;
  return { pts, ep, ev, wet, D, U, reset() { clear = true; },
    step(dt, t) {
      if (clear) { clear = false; for (const r of [...pos, ...vel]) { renderer.setRenderTarget(r); renderer.setClearColor(0, 0); renderer.clear(); } }
      U.dt.value = dt; U.time.value = t % 1000; U.tp.value = pos[0].texture; U.tv.value = vel[0].texture;
      fullQuad(renderer, vm, vel[1]); fullQuad(renderer, pm, pos[1]); renderer.setRenderTarget(null);
      pos.reverse(); vel.reverse(); U.tp.value = pos[0].texture; U.tv.value = vel[0].texture;
    } };
}

// --- planar reflection about y = 0: the scene is drawn again from a camera below the surface
function makeMirror(renderer, hdr) {
  const rt = new THREE.WebGLRenderTarget(256, 256, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType }), vc = new THREE.PerspectiveCamera();
  const dir = new THREE.Vector3(), up = new THREE.Vector3(), pl = new THREE.Plane(), q = new THREE.Vector4(), c4 = new THREE.Vector4(), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere();
  return { tex: rt.texture, size(w, h) { rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)); },
    draw(scene, cam, world, hide) {
      fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const seen = world.T.lakes.some(([x, z, r]) => { ball.center.set(x, 0, z); ball.radius = r; return Math.hypot(cam.position.x - x, cam.position.z - z) < r + 190 && fr.intersectsSphere(ball); });
      if (!seen || cam.position.y < .05) return false;
      cam.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      vc.position.set(cam.position.x, -cam.position.y, cam.position.z); vc.up.set(up.x, -up.y, up.z);
      vc.lookAt(vc.position.x + dir.x, vc.position.y - dir.y, vc.position.z + dir.z); vc.updateMatrixWorld();
      vc.projectionMatrix.copy(cam.projectionMatrix);
      world.mirror.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      // slanted near plane, so nothing under the surface is drawn
      pl.set(dir.set(0, 1, 0), .02).applyMatrix4(vc.matrixWorldInverse); c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      const e = vc.projectionMatrix.elements; q.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q));
      e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      const was = hide.map(o => o.visible), au = renderer.shadowMap.autoUpdate; hide.forEach(o => o.visible = false); renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(null);
      hide.forEach((o, i) => o.visible = was[i]); renderer.shadowMap.autoUpdate = au; return true;
    } };
}

// --- motion blur: static pixels use camera movement, jeeps and wheels each write their own velocity
function makeBlur(renderer) {
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const vrt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const vs = new THREE.Scene(), prev = new THREE.Matrix4(), vp = new THREE.Matrix4(), M = () => ({ value: new THREE.Matrix4() }); let items = [], fresh = true; vs.matrixWorldAutoUpdate = false;
  const U = { tc: { value: main.texture }, td: { value: main.depthTexture }, tv: { value: vrt.texture }, inv: M(), prev: M(), amount: { value: 0 }, near: { value: .3 }, far: { value: 1400 }, px: { value: new THREE.Vector2() } };
  const out = new THREE.ShaderMaterial({ uniforms: U, vertexShader: QUAD_V, depthTest: false, depthWrite: false, fragmentShader: `
    precision highp float; precision highp sampler2D; uniform sampler2D tc,td,tv; uniform mat4 inv,prev; uniform float amount,near,far; uniform vec2 px;
    float lin(float d){ return near*far/(far-d*(far-near)); }
    vec3 film(vec3 x){ return mix(x,.72+.28*(1.-exp(-(x-.72)/.28)),step(.72,x)); }
    void main(){ vec2 uv=gl_FragCoord.xy*px; float d=texture2D(td,uv).r, z=lin(d); vec3 col=texture2D(tc,uv).rgb;
      if(amount>0.){
        vec4 w=inv*vec4(vec3(uv,d)*2.-1.,1.); w/=w.w; vec4 o=prev*w; vec2 v=uv-(o.xy/o.w*.5+.5);
        vec4 c=texture2D(tv,uv); bool own=c.a>.5&&c.z<z+.4; if(own) v=c.xy;
        // let a fast jeep smear past its own outline
        if(!own) for(int i=0;i<4;i++){ vec2 q=uv+vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)*px*9.; vec4 n=texture2D(tv,q); if(n.a>.5&&n.z<z&&n.z<lin(texture2D(td,q).r)+.4&&length(n.xy)>length(v)) v=n.xy; }
        v*=amount; v*=min(1.,.045/max(length(v),1e-5));
        if(length(v/px)>.7){
          float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), t=1.;
          for(int i=0;i<11;i++){ vec2 q=uv+v*((float(i)+j)/11.-.5); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue;
            vec4 n=texture2D(tv,q); float s=n.a>.5&&!own&&n.z<z-.5&&length(n.xy)*amount<length(v)*.5?0.:1.; // a sharp jeep must not bleed into the background
            if(own&&n.a<.5&&length(v)<.004) s=0.;
            col+=min(texture2D(tc,q).rgb,vec3(6.))*s; t+=s; }
          col/=t; }
      }
      gl_FragColor=vec4(film(col),1.);
      #include <colorspace_fragment>
    }` });
  const vmat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { cur: M(), old: M() },
    vertexShader: 'uniform mat4 cur,old; varying vec4 a,b; void main(){ a=cur*vec4(position,1.); b=old*vec4(position,1.); gl_Position=a; }',
    fragmentShader: 'varying vec4 a,b; void main(){ gl_FragColor=vec4((a.xy/a.w-b.xy/max(b.w,.05))*.5,a.w,1.); }' });
  return { main, cut() { fresh = true; },
    size(w, h) { main.setSize(w, h); vrt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); U.px.value.set(1 / w, 1 / h); },
    track(meshes) { for (const i of items) { vs.remove(i.m); i.m.material.dispose(); } items = meshes.map(src => { const m = new THREE.Mesh(src.geometry, vmat()); m.frustumCulled = false; vs.add(m); return { src, m, old: new THREE.Matrix4() }; }); fresh = true; },
    draw(scene, cam, dt, on) {
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (fresh) { prev.copy(vp); for (const i of items) i.old.copy(i.src.matrixWorld); fresh = false; }
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, cam);
      U.amount.value = on && dt > 0 ? Math.min(.9 / (dt * 60), 1.5) : 0; // same smear at any frame rate
      if (U.amount.value) {
        for (const i of items) { i.m.material.uniforms.cur.value.multiplyMatrices(vp, i.src.matrixWorld); i.m.material.uniforms.old.value.multiplyMatrices(prev, i.old); i.old.copy(i.src.matrixWorld); }
        renderer.setRenderTarget(vrt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(vs, cam);
        U.inv.value.copy(vp).invert(); U.prev.value.copy(prev); prev.copy(vp);
      }
      fullQuad(renderer, out, null);
    } };
}
