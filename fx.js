// Finishing pass: soft shade where things meet, a glow round lights after dark, a light grade. Skipped on machines that struggle.
window.FX = (THREE, R) => {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene.add(quad);
  const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mat = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'precision highp float;precision highp sampler2D;varying vec2 v;' + f, uniforms: u, depthTest: false, depthWrite: false });
  const thumb = matchMedia('(pointer: coarse)').matches; let main, ao, ao2, b1, b2, W = 0, H = 0, SA = 0, lite = false, gain = -1, scale = 1; const T = v => ({ value: v }), half = { type: THREE.HalfFloatType, depthBuffer: false }, flat = { depthBuffer: false };
  // the scene may fill only part of its picture (ks of it), so sharpness can change from one frame to the next without anything being rebuilt
  const KS = 'uniform vec2 ks,km;vec2 K(vec2 u){return clamp(u*ks,vec2(0.),km);}', ks = T(new THREE.Vector2(1, 1)), km = T(new THREE.Vector2(1, 1));
  const aoM = mat(KS + `uniform sampler2D d;uniform mat4 pi,p;uniform vec2 px;uniform float rad;
vec3 pos(vec2 u){vec4 q=pi*vec4(u*2.-1.,texture2D(d,K(u)).r*2.-1.,1.);return q.xyz/q.w;}
vec2 tx(vec2 u){return (floor(u/px)+.5)*px;}
void main(){vec2 v=tx(v);vec3 o=pos(v);if(texture2D(d,K(v)).r>.9999){gl_FragColor=vec4(1.);return;}
vec3 a=pos(v+vec2(px.x,0.))-o,b=o-pos(v-vec2(px.x,0.)),c=pos(v+vec2(0.,px.y))-o,e=o-pos(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,k=0.;
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=float(i)*2.39996+r;vec3 s=o+(n*.25+vec3(cos(g),sin(g),0.))*rad*f;vec4 q=p*vec4(s,1.);vec2 u=tx(q.xy/q.w*.5+.5);vec3 w=pos(u)-o;float l=length(w);k+=max(0.,dot(n,w/(l+1e-4))-.12)*smoothstep(rad*1.5,rad*.2,l);}
gl_FragColor=vec4(clamp(1.-k/12.*2.5,0.,1.));}`, { d: T(null), pi: T(new THREE.Matrix4()), p: T(new THREE.Matrix4()), px: T(new THREE.Vector2()), rad: T(1.5), ks, km });
  const blurM = mat(KS + `uniform sampler2D t,d;uniform vec2 px;uniform float nf;void main(){float z=texture2D(d,K(v)).r,s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 u=v+(vec2(x,y)+.5)*px;float k=exp(-abs(texture2D(d,K(u)).r-z)*nf);s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4));}`, { t: T(null), d: T(null), px: T(new THREE.Vector2()), nf: T(2600), ks, km });
  const briM = mat(KS + 'uniform sampler2D t;uniform float th;void main(){vec3 c=min(texture2D(t,K(v)).rgb,vec3(2.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.45,l),1.);}', { t: T(null), th: T(.9), ks, km });
  const gauM = mat('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: T(null), px: T(new THREE.Vector2()) });
  const outM = mat(KS + `uniform sampler2D t,a,b;uniform float gl,vi,ex,gn;vec3 s(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,K(v)).rgb;float o=mix(1.,texture2D(a,v).r,gn);c*=mix(vec3(.34,.27,.44),vec3(1.),o);c+=texture2D(b,v).rgb*gl;c*=ex;c=s(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);c=mix(c,c*c*(3.-2.*c),.16);vec2 q=v-.5;c*=1.-vi*dot(q,q);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: T(null), a: T(null), b: T(null), gl: T(0), vi: T(.34), ex: T(1), gn: T(1), ks, km });
  const go = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(scene, cam); };
  function size(w, h) {
    const sa = thumb || w * h > 2.4e6 ? 2 : 4; if (w === W && h === H && sa === SA) return; W = w; H = h; SA = sa; for (const x of [main, ao, ao2, b1, b2]) { x?.depthTexture?.dispose(); x?.dispose(); }
    main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: sa }); main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const x = Math.ceil(w / 2), y = Math.ceil(h / 2); ao = new THREE.WebGLRenderTarget(x, y, flat); ao2 = new THREE.WebGLRenderTarget(x, y, flat); b1 = new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), half); b2 = b1.clone();
  }
  const none = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); none.needsUpdate = true; const D = new THREE.Vector2(); let calls = {};
  return {
    get info() { return calls; }, set lite(v) { lite = v; }, get lite() { return lite; }, set scale(v) { scale = v; }, get scale() { return scale; }, snap() { gain = -1; },
    render(sc, camera, night, rad = 1.5) {
      R.getDrawingBufferSize(D); size(D.x, D.y); const w = Math.max(2, Math.round(W * scale)), h = Math.max(2, Math.round(H * scale)); main.viewport.set(0, 0, w, h); ks.value.set(w / W, h / H); km.value.set((w - .5) / W, (h - .5) / H);
      gain = gain < 0 ? +!lite : lite ? Math.max(0, gain - .03) : Math.min(1, gain + .02); outM.uniforms.gn.value = gain; R.setRenderTarget(main); R.render(sc, camera); calls = { calls: R.info.render.calls, tris: R.info.render.triangles };
      if (gain <= 0) { outM.uniforms.t.value = main.texture; outM.uniforms.a.value = outM.uniforms.b.value = none; outM.uniforms.gl.value = 0; go(outM, null); return; }
      aoM.uniforms.d.value = blurM.uniforms.d.value = main.depthTexture; aoM.uniforms.pi.value.copy(camera.projectionMatrixInverse); aoM.uniforms.p.value.copy(camera.projectionMatrix); aoM.uniforms.px.value.set(1 / w, 1 / h); aoM.uniforms.rad.value = rad; go(aoM, ao); blurM.uniforms.t.value = ao.texture; blurM.uniforms.px.value.set(2 / W, 2 / H); go(blurM, ao2);
      briM.uniforms.t.value = main.texture; briM.uniforms.th.value = night > .3 ? .62 : 1.02; go(briM, b1); for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; gauM.uniforms.t.value = b1.texture; gauM.uniforms.px.value.set(4 / W * k, 0); go(gauM, b2); gauM.uniforms.t.value = b2.texture; gauM.uniforms.px.value.set(0, 4 / H * k); go(gauM, b1); }
      outM.uniforms.t.value = main.texture; outM.uniforms.a.value = ao2.texture; outM.uniforms.b.value = b1.texture; outM.uniforms.gl.value = (.22 + night * .7) * gain; go(outM, null);
    },
  };
};
