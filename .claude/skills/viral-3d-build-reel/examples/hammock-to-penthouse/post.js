// HDR finishing: ambient occlusion, mist hugging the water, far depth-of-field, bloom, ACES, grade, grain.
import * as THREE from 'three';
import { cloudTex } from './materials.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const POS = `uniform sampler2D tD;uniform mat4 iPV;uniform vec3 eye;varying vec2 u;vec3 wpos(vec2 q){vec4 p=iPV*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return p.xyz/p.w;}`;
export function makePost(r, W, H) {
  const rt = (s, o = {}) => new THREE.WebGLRenderTarget(Math.round(W / s), Math.round(H / s), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = rt(1, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }), ao = rt(2), ao2 = rt(2), look = rt(1), b1 = rt(4), b2 = rt(4), c1 = rt(12), c2 = rt(12);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const iPV = new THREE.Matrix4(), eye = new THREE.Vector3(), px = new THREE.Vector2(1 / W, 1 / H);
  const M = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false });
  const pass = (m, t) => { quad.material = m; r.setRenderTarget(t); r.render(sc, cam); };
  const mAO = M(POS + `uniform float asp;void main(){float z=texture2D(tD,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}vec3 p=wpos(u);vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,eye-p)<0.)n=-n;float d=length(eye-p),rad=.34/d,o=0.,a=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283;
    for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;a+=2.4;vec2 q=u+vec2(cos(a),sin(a)*asp)*rad*sqrt(k);vec3 v=wpos(q)-p;float l=length(v);o+=max(dot(v/l,n)-.12,0.)*smoothstep(.55,.12,l);}gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.3,0.,1.)),1.);}`, { tD: main.depthTexture, iPV, eye, asp: W / H });
  const mBlur = M(`uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 c=texture2D(t,u)*.2;float w[4];w[0]=.16;w[1]=.12;w[2]=.08;w[3]=.04;for(int i=0;i<4;i++){vec2 o=d*(float(i)+1.);c+=(texture2D(t,u+o)+texture2D(t,u-o))*w[i];}gl_FragColor=c;}`, { t: null, d: new THREE.Vector2() });
  // AO + mist + far blur, still in HDR
  const mLook = M(POS + `uniform sampler2D t,tAO,tC;uniform vec2 px;uniform float time,focus,mist;uniform vec3 mistC;
    void main(){vec3 p=wpos(u);float dz=texture2D(tD,u).r,d=dz>.99999?400.:length(p-eye),coc=smoothstep(focus+5.,focus+60.,d)*2.2*(1./px.x/1080.);vec3 c=vec3(0.);float w=0.;
      if(coc>.4){float a=0.;for(int i=0;i<18;i++){a+=2.4;vec2 q=u+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/18.)*coc*px*1.6;float e=length(wpos(q)-eye),k=e>focus+1.5?1.:.0;c+=min(texture2D(t,q).rgb,vec3(6.))*k;w+=k;}}
      c=w>0.?c/w:texture2D(t,u).rgb; c*=mix(1.,texture2D(tAO,u).r,smoothstep(30.,12.,d));
      vec3 dir=(p-eye)/max(length(p-eye),1e-4);float top=.55,far=min(d,46.),a=0.,b=far;if(eye.y>top){if(dir.y>=0.)b=0.;else a=(eye.y-top)/-dir.y;}
      if(b>a){float s=(b-a)/12.,m=0.;for(int i=0;i<12;i++){vec3 q=eye+dir*(a+s*(float(i)+.5));float n=texture2D(tC,q.xz*.055+vec2(time*.006,time*.003)).r*.65+texture2D(tC,q.xz*.17-vec2(time*.011,0.)).r*.35;m+=exp(-max(q.y,0.)*6.5)*smoothstep(.4,.72,n+.06)*s;}c=mix(c,mistC,(1.-exp(-m*mist))*.8);}
      gl_FragColor=vec4(c,1.);}`, { tD: main.depthTexture, iPV, eye, t: main.texture, tAO: ao.texture, tC: cloudTex(), px, time: 0, focus: 5, mist: .2, mistC: new THREE.Color() });
  const mBright = M(`uniform sampler2D t;varying vec2 u;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(8.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}`, { t: look.texture });
  const mCopy = M('uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', { t: b1.texture });
  const mOut = M(`uniform sampler2D t,b,c;uniform float time,gloom,exposure;varying vec2 u;
    vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 x=texture2D(t,u).rgb+texture2D(b,u).rgb*.3+texture2D(c,u).rgb*.22;x*=exposure;x=aces(x);float l=dot(x,vec3(.2126,.7152,.0722));
      x=mix(vec3(l),x,1.12);x+=mix(vec3(-.012,.004,.02),vec3(.022,.006,-.02),smoothstep(.1,.75,l));x=mix(x,x*vec3(.92,.98,1.06),gloom);
      vec2 q=u-.5;x*=1.-dot(q,q)*.75;x=pow(max(x,0.),vec3(1./2.2));x+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(x,1.);}`, { t: look.texture, b: b1.texture, c: c1.texture, time: 0, gloom: 0, exposure: 1 });
  const blur = (a, b, s, n = 1) => { for (let i = 0; i < n; i++) { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(s / a.width, 0); pass(mBlur, b); mBlur.uniforms.t.value = b.texture; mBlur.uniforms.d.value.set(0, s / a.height); pass(mBlur, a); } };
  return (scene, camera, { t, gloom, focus, mistColor, mist = .2, exposure = 1 }) => {
    r.setRenderTarget(main); r.render(scene, camera);
    iPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); eye.copy(camera.position);
    pass(mAO, ao); blur(ao, ao2, 1);
    Object.assign(mLook.uniforms.time, { value: t }); mLook.uniforms.focus.value = focus; mLook.uniforms.mist.value = mist; mLook.uniforms.mistC.value.copy(mistColor); pass(mLook, look);
    pass(mBright, b1); blur(b1, b2, 1.2, 1); pass(mCopy, c1); blur(c1, c2, 1.3, 2);
    mOut.uniforms.time.value = t; mOut.uniforms.gloom.value = gloom; mOut.uniforms.exposure.value = exposure; pass(mOut, null);
  };
}
