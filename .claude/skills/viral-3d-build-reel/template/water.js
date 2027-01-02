// Lake surface: true planar mirror (Reflector) + layered normals + Fresnel + hull ripples + rain rings.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { waterNormals } from './materials.js';
export function makeWater(res, skyDir) {
  const shader = {
    name: 'Lake',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tN: { value: null }, time: { value: 0 }, gloom: { value: 0 }, boat: { value: new THREE.Vector4() }, hull: { value: new THREE.Vector2(.93, .56) }, fogC: { value: new THREE.Color() }, sunDir: { value: skyDir.clone().normalize() } },
    vertexShader: `uniform mat4 textureMatrix; uniform float time; varying vec4 vUv; varying vec3 wp;
      void main(){ vec3 p=position; p.z+=.022*sin(p.x*1.3+time*1.3)*cos(p.y*1.1+time)+.012*sin(p.x*3.1-time*1.9+p.y*2.); vUv=textureMatrix*vec4(p,1.); wp=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }`,
    fragmentShader: `uniform vec3 color,fogC,sunDir; uniform sampler2D tDiffuse,tN; uniform float time,gloom; uniform vec4 boat; uniform vec2 hull; varying vec4 vUv; varying vec3 wp;
      vec2 nm(vec2 p){ return texture2D(tN,p).xy*2.-1.; }
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec2 drops(vec2 p,float s){ vec2 n=vec2(0.); for(int i=0;i<2;i++){ vec2 q=p*s+float(i)*3.7, c=floor(q), f=fract(q)-.5; float r=h2(c+float(i)*9.), ph=fract(time*1.4+r); vec2 o=(vec2(h2(c+2.),h2(c+5.))-.5)*.4; float d=length(f-o), k=d-ph*.4; n+=normalize(f-o+1e-4)*cos(k*50.)*smoothstep(.09,0.,abs(k))*(1.-ph); } return n; }
      void main(){
        vec2 p=wp.xz; vec3 V=cameraPosition-wp; float d=length(V); V/=d;
        vec2 e=p-boat.xy; float cs=cos(boat.z),sn=sin(boat.z); e=vec2(cs*e.x-sn*e.y,sn*e.x+cs*e.y); vec2 q=e/hull; float r=length(q);
        if(r<.9) discard;
        vec2 n=nm(p*.09+time*vec2(.011,.007))*.8+nm(p*.27-time*vec2(.017,-.013))*.6+nm(p*.8+time*vec2(.03,.037))*.38;
        n*=.2*mix(1.,.3,smoothstep(4.,30.,d));
        float ring=sin(r*13.-time*4.5)*exp(-(r-1.)*1.5)*(.35+boat.w); n+=normalize(p-boat.xy)*ring*.13;
        if(gloom>.01) n+=drops(p,2.6)*.35*gloom*smoothstep(14.,3.,d);
        vec3 N=normalize(vec3(n.x,1.,n.y)); float c=max(dot(N,V),0.);
        float F=.05+.95*pow(1.-c,3.4);
        vec2 uv=vUv.xy/vUv.w+n*vec2(.16,.3); vec3 R=vec3(0.); float sp=.004+.012*smoothstep(3.,20.,d);
        for(int i=0;i<7;i++){ float k=float(i)-3.; R+=min(texture2D(tDiffuse,clamp(uv+vec2(sin(k*2.)*.0015,k*sp),.002,.998)).rgb,vec3(.95)); } R/=7.;
        float shade=mix(.45,1.,smoothstep(.95,1.9,length((e-vec2(-.25,.2))/hull)));
        vec3 body=color*(.55+.45*c)*shade; body+=vec3(.02,.06,.055)*max(n.x+n.y,0.)*4.;
        vec3 col=mix(body,R*mix(vec3(1.),vec3(.86,.96,1.),.6),F);
        float s=max(dot(reflect(-V,N),sunDir),0.); col+=vec3(1.,.66,.38)*(pow(s,900.)*2.+pow(s,90.)*.05)*(1.-gloom);
        float foam=smoothstep(.09,0.,abs(r-1.02-.04*texture2D(tN,p*1.9+time*.05).x))*smoothstep(.45,.65,texture2D(tN,p*2.7-time*.04).y); col=mix(col,vec3(.75,.8,.78),foam*.4);
        col=mix(col,fogC,smoothstep(12.,48.,d)*.6);
        gl_FragColor=vec4(col,mix(.86,1.,smoothstep(.0,.35,F))); }`,
  };
  const w = new Reflector(new THREE.PlaneGeometry(90, 90, 160, 160), { textureWidth: res, textureHeight: Math.round(res * 16 / 9), clipBias: .002, multisample: 4, color: 0x0d3f48, shader });
  w.rotation.x = -Math.PI / 2; w.renderOrder = -1; w.material.transparent = true; w.material.uniforms.tN.value = waterNormals();
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: 0x04191f })); bed.rotation.x = -Math.PI / 2; bed.position.y = -1; 
  const g = new THREE.Group(); g.add(w, bed); g.userData.u = w.material.uniforms; return g;
}
