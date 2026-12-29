// Pasca-proses: AO layar, pantulan layar (SSR), bloom, motion blur, dan pewarnaan akhir.
import * as T from 'three';
import { WET } from './city.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r, q) { this.r = r; this.scene = new T.Scene(); this.cam = new T.Camera(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); this.prev = new T.Matrix4(); this.first = true;
    const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    const sh = (u, f) => new T.ShaderMaterial({ uniforms: U(u), vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 v;\n' + f, depthTest: false, depthWrite: false });
    const REC = 'uniform highp sampler2D tD;uniform mat4 uIP,uIV,uPr,uVi;uniform vec2 uPx;vec3 vp(vec2 u){float z=texture2D(tD,u).r;vec4 p=uIP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}float h1(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
    this.ao = sh({ tD: null, tC: null, uIP: null, uIV: null, uPr: null, uVi: null, uPx: new T.Vector2(), uSSR: 1 }, REC + `uniform sampler2D tC;uniform float uSSR;${WET}
void main(){float z=texture2D(tD,v).r;if(z>=.99999){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 p=vp(v);vec3 a=vp(v+vec2(uPx.x,0.)),b=vp(v-vec2(uPx.x,0.)),c=vp(v+vec2(0.,uPx.y)),d=vp(v-vec2(0.,uPx.y));
vec3 dx=abs(a.z-p.z)<abs(b.z-p.z)?a-p:p-b,dy=abs(c.z-p.z)<abs(d.z-p.z)?c-p:p-d;vec3 n=normalize(cross(dx,dy));float ds=-p.z;float ao=1.;
if(ds<90.){float R=.9;float rs=min(.22,R*uPr[1][1]*.5/ds);float o=0.;float rn=h1(gl_FragCoord.xy)*6.2832;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.;float t=rn+float(i)*2.39996;vec2 u=v+vec2(cos(t)*uPr[0][0]/uPr[1][1],sin(t))*rs*f;vec3 q=vp(u)-p;float l=length(q);o+=max(0.,dot(q,n)/(l+.0001)-.10-.02*ds*.1)*smoothstep(R*1.6,R*.3,l);}ao=clamp(1.-o/9.*2.1,0.,1.);ao=mix(ao,1.,smoothstep(55.,90.,ds));}
vec3 col=vec3(0.);
if(uSSR>.5&&ds<70.){vec4 w=uIV*vec4(p,1.);vec3 wn=mat3(uIV)*n;if(abs(w.y)<.06&&wn.y>.9){float wet=wetMask(w.xz);float base=.10;float k=max(wet,base);
 vec3 V=normalize(p);vec3 Nn=normalize(mat3(uVi)*vec3(0.,1.,0.));vec3 Rr=reflect(V,Nn);float fr=.03+.97*pow(1.-max(0.,dot(-V,Nn)),5.);float st=.22+ds*.02;vec3 q=p+Nn*.02;float j=h1(gl_FragCoord.xy+17.);q+=Rr*st*j;vec2 hit=vec2(-1.);float th=.6;
 for(int i=0;i<26;i++){q+=Rr*st;st*=1.13;vec4 s=uPr*vec4(q,1.);vec2 u=s.xy/s.w*.5+.5;if(s.w<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float sz=vp(u).z;float df=sz-q.z;if(df>0.&&df<st*1.4+th){hit=u;break;}}
 if(hit.x>=0.){float e=smoothstep(0.,.10,hit.x)*smoothstep(1.,.90,hit.x)*smoothstep(1.,.88,hit.y);col=min(texture2D(tC,hit).rgb,vec3(6.))*fr*k*e*smoothstep(70.,45.,ds)*mix(.6,1.,wet);}}}
gl_FragColor=vec4(sqrt(col),ao);}`);
    this.blur = sh({ t: null, tD: null, uIP: null, uIV: null, uPr: null, uVi: null, uPx: new T.Vector2() }, REC + `uniform sampler2D t;uniform vec2 uDir;void main(){float z=vp(v).z;vec4 s=vec4(0.);float w=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){vec2 u=v+(vec2(float(x),float(y))-.5)*uPx;float k=exp(-abs(vp(u).z-z)*3./(1.-z*.05));s+=texture2D(t,u)*k;w+=k;}gl_FragColor=s/max(w,.001);}`);
    this.down = sh({ t: null, uPx: new T.Vector2(), uK: 0 }, 'uniform sampler2D t;uniform vec2 uPx;uniform float uK;vec3 s(vec2 o){return min(texture2D(t,v+o*uPx).rgb,vec3(20.));}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;if(uK>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-1.15)/max(l,.001);}gl_FragColor=vec4(c,1.);}');
    this.up = sh({ t: null, uPx: new T.Vector2() }, 'uniform sampler2D t;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(t,v+vec2(float(x),float(y))*uPx).rgb*w;}gl_FragColor=vec4(c/16.*.85,1.);}'); this.up.blending = T.AdditiveBlending; this.up.transparent = true;
    this.fin = sh({ tC: null, tA: null, tB: null, tD: null, uIP: null, uIV: null, uPr: null, uVi: null, uPx: new T.Vector2(), uPrev: new T.Matrix4(), uCar: new T.Vector3(), uMB: 1, uAO: 1, uT: 0, uFade: 0, uSun: new T.Vector3() }, REC + `uniform sampler2D tC,tA,tB;uniform mat4 uPrev;uniform vec3 uCar,uSun;uniform float uMB,uAO,uT,uFade;
vec3 tone(vec3 x){x*=1.5;const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
vec3 base(vec2 u){vec3 c=texture2D(tC,u).rgb;if(uAO>.5){vec4 a=texture2D(tA,u);c=c*mix(.12,1.,a.a)+a.rgb*a.rgb;}return c;}
void main(){vec3 c;float z=texture2D(tD,v).r;vec2 vel=vec2(0.);
if(uMB>.001){vec3 p=vp(v);vec4 w=uIV*vec4(p,1.);vec4 q=uPrev*w;vec2 pu=q.xy/q.w*.5+.5;vel=(v-pu)*uMB;float l=length(vel);vel*=min(1.,.045/max(l,1e-5));vec2 dc=w.xz-uCar.xz;vel*=smoothstep(2.6,5.,length(dc)+max(0.,w.y-2.2)*2.);}
if(dot(vel,vel)>2e-7){c=vec3(0.);float j=h1(gl_FragCoord.xy+uT)-.5;for(int i=0;i<7;i++)c+=min(base(v-vel*((float(i)+j)/7.)),vec3(30.));c/=7.;}else c=base(v);
c+=texture2D(tB,v).rgb*.085;
c=tone(c);
// pewarnaan: bayangan agak biru, cahaya hangat, kontras lembut
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*c*(3.-2.*c),.32);c=mix(vec3(l),c,1.13);c+=mix(vec3(-.004,.000,.010),vec3(.016,.007,-.014),smoothstep(.12,.72,l));
c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
vec2 g=v-.5;c*=1.-.42*dot(g,g);c+=(h1(gl_FragCoord.xy+uT*7.)-.5)/200.;c*=1.-uFade;gl_FragColor=vec4(c,1.);}`);
    this.setQuality(q); }
  setQuality(q) { this.q = q; this.w = 0; }
  size(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.dispose(); const rt = (a, b, o = {}) => new T.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
    this.main = rt(w, h, { depthBuffer: true, samples: this.q.msaa }); this.main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.main.depthTexture.minFilter = this.main.depthTexture.magFilter = T.NearestFilter;
    if (this.q.ao) { const a = w >> 1, b = h >> 1; this.a1 = rt(a, b, { type: T.UnsignedByteType }); this.a2 = rt(a, b, { type: T.UnsignedByteType }); }
    this.bl = []; let a = w >> 1, b = h >> 1; for (let k = 0; k < 5; k++) { this.bl.push(rt(a, b)); a >>= 1; b >>= 1; } this.first = true; }
  dispose() { for (const t of [this.main, this.a1, this.a2, ...(this.bl || [])]) t?.dispose(); this.a1 = this.a2 = null; }
  pass(m, target, clear = true) { this.quad.material = m; this.r.setRenderTarget(target); const ac = this.r.autoClear; this.r.autoClear = clear; this.r.render(this.scene, this.cam); this.r.autoClear = ac; }
  render(scene, cam, o) { const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const M = m => { const u = m.uniforms; u.tD.value = this.main.depthTexture; u.uIP.value = cam.projectionMatrixInverse; u.uIV.value = cam.matrixWorld; u.uPr.value = cam.projectionMatrix; u.uVi.value = cam.matrixWorldInverse; };
    if (this.q.ao) { M(this.ao); this.ao.uniforms.uPx.value.set(2 / this.w, 2 / this.h); this.ao.uniforms.tC.value = this.main.texture; this.ao.uniforms.uSSR.value = this.q.ssr ? 1 : 0; this.pass(this.ao, this.a1); M(this.blur); this.blur.uniforms.t.value = this.a1.texture; this.blur.uniforms.uPx.value.set(2 / this.w, 2 / this.h); this.pass(this.blur, this.a2); }
    let src = this.main; this.bl.forEach((t, k) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.uPx.value.set(1 / src.width, 1 / src.height); this.down.uniforms.uK.value = k ? 0 : 1; this.pass(this.down, t); src = t; }); for (let k = this.bl.length - 1; k > 0; k--) { this.up.uniforms.t.value = this.bl[k].texture; this.up.uniforms.uPx.value.set(1 / this.bl[k].width, 1 / this.bl[k].height); this.pass(this.up, this.bl[k - 1], false); }
    const f = this.fin, u = f.uniforms; M(f); const vpm = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uPrev.value.copy(this.first ? vpm : this.prev); this.prev.copy(vpm); this.first = false; u.tC.value = this.main.texture; u.tA.value = this.a2?.texture || null; u.tB.value = this.bl[0].texture; u.uAO.value = this.q.ao ? 1 : 0; u.uMB.value = this.q.mb ? o.blur : 0; u.uCar.value.copy(o.car); u.uT.value = o.time % 10; u.uFade.value = o.fade; this.pass(f, null); }
}
