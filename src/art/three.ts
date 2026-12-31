import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHIBI } from './chibi'
import { FINISH, GEOS, type Finish, type Geo } from './models'

/** Khối chuẩn, mỗi khối nằm gọn trong hộp 1 × 1 × 1. */
function solids(): Record<Geo, T.BufferGeometry> {
  const tube = new T.LatheGeometry([[0, -0.5], [0.46, -0.5], [0.5, -0.44], [0.5, 0.44], [0.46, 0.5], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 22)
  const cone = new T.LatheGeometry([[0, -0.5], [0.46, -0.5], [0.5, -0.45], [0.34, 0.42], [0.28, 0.5], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 14)
  const slant = new T.CylinderGeometry(0.5, 0.5, 1, 16, 4)
  const p = slant.attributes.position
  // Đầu son vát chéo.
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.4) p.setY(i, 0.24 + p.getX(i) * 0.52)
  slant.computeVertexNormals()
  // Váy và mái tròn: loe từ trên xuống, có đáy nên nhìn từ dưới không thấy rỗng.
  const bell = new T.LatheGeometry([[0, -0.44], [0.44, -0.46], [0.5, -0.5], [0.49, -0.42], [0.42, -0.2], [0.33, 0.12], [0.24, 0.4], [0.22, 0.5], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 26)
  // Chóp nhọn đầu tròn cho tai mèo.
  const tip = new T.LatheGeometry([[0, -0.5], [0.46, -0.5], [0.5, -0.4], [0.38, -0.08], [0.22, 0.28], [0.1, 0.45], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 14)
  const dome = new T.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.25, 0).scale(1, 2, 1)
  const flat = (s: T.Shape, bevel: number) => {
    const g = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.2, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 })
    g.computeBoundingBox()
    const b = g.boundingBox!, size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3())
    return toCreasedNormals(g.translate(-mid.x, -mid.y, -mid.z).scale(1 / size.x, 1 / size.y, 1 / size.z), 1)
  }
  const h = new T.Shape(); h.moveTo(0, -0.45); h.bezierCurveTo(-0.75, 0.05, -0.42, 0.6, 0, 0.22); h.bezierCurveTo(0.42, 0.6, 0.75, 0.05, 0, -0.45)
  const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i + Math.PI / 2, r = i % 2 ? 0.27 : 0.5; if (i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r); else st.moveTo(Math.cos(a) * r, Math.sin(a) * r) }
  return { ball: new T.SphereGeometry(0.5, 16, 11), bead: new T.SphereGeometry(0.5, 8, 6), box: new RoundedBoxGeometry(1, 1, 1, 2, 0.12), slab: new T.BoxGeometry(1, 1, 1), tube, cone, slant, heart: flat(h, 0.09), star: flat(st, 0.07), pill: new T.CapsuleGeometry(0.25, 0.5, 5, 14).scale(2, 1, 2), bell, torus: new T.TorusGeometry(0.44, 0.06, 7, 26).rotateX(Math.PI / 2).scale(1, 8.3, 1), dome, tip, ...(Object.fromEntries(Object.entries(CHIBI).map(([k, f]) => [k, f()])) as Record<keyof typeof CHIBI, T.BufferGeometry>) }
}

/**
 * Một bộ tô cho mọi khối: ánh sáng dịu, điểm sáng giả lập và phản chiếu giả theo hướng nhìn.
 * Không đọc ảnh môi trường nên nhẹ hơn hẳn vật liệu PBR, điện thoại yếu vẫn vẽ kịp.
 */
export function paint(color?: string) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color ?? '#ffffff') } },
    vertexShader: `uniform vec3 tint;varying vec3 vN;varying vec3 vC;varying vec3 vAt;varying vec4 vFx;varying vec2 vMat;varying vec2 vU;varying vec3 vP;
      #ifdef USE_INSTANCING
      attribute vec4 aFx;attribute vec2 aMat;
      #endif
      void main(){
        #ifdef USE_INSTANCING
        mat4 m=modelMatrix*instanceMatrix;vFx=aFx;vMat=aMat;vC=instanceColor;
        #else
        mat4 m=modelMatrix;vFx=vec4(0.);vMat=vec2(.7,0.);vC=tint;
        #endif
        vec4 w=m*vec4(position,1.);vAt=w.xyz;vU=uv;vP=position;
        vec3 k=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
        vN=mat3(m)*(normal/max(k,vec3(1e-8)));
        gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN;varying vec3 vC;varying vec3 vAt;varying vec4 vFx;varying vec2 vMat;varying vec2 vU;varying vec3 vP;
      #define EYE 1.13
      float ell(vec2 q,vec2 r){return (length(q/r)-1.)*min(r.x,r.y);}
      float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
      // Khuôn mặt vẽ theo góc trên quả cầu nên luôn ôm mặt cong, không bao giờ rời hay chìm vào da.
      // vFx: độ mở mắt, tâm trạng (0 mỉm cười, 1 cười tươi, 2 thắc mắc, 3 chăm chú), hướng nhìn ngang và dọc.
      vec3 drawn(vec3 skin){
        vec3 p=normalize(vP);float a=atan(p.x,p.z),b=asin(clamp(p.y,-1.,1.)),w=clamp(max(fwidth(b),length(dFdx(p))+length(dFdy(p))),.004,.09)*.6;
        if(p.z<.1)return skin;
        #define ON(d) (1.-smoothstep(-w,w,d))
        vec3 c=skin,dark=vec3(.044,.012,.011);float o=vFx.x,mood=vFx.y,s=a<0.?-1.:1.;
        vec2 k=vec2((a-s*.48)*s,b+.15)/EYE,g=vec2(vFx.z*s,vFx.w)*.045;
        c=mix(c,vec3(.98,.32,.34),.62*exp(-dot((k-vec2(.25,-.25))/vec2(.17,.1),(k-vec2(.25,-.25))/vec2(.17,.1))));
        if(o>.22){
          float open=.245*o,white=ell(k-vec2(.012,0.),vec2(.185,open)),iris=ell(k-g,vec2(.155,open*.96));
          c=mix(c,vec3(1.,.96,.93),ON(white));
          vec3 brown=mix(vec3(.40,.135,.05),vec3(.07,.018,.013),smoothstep(-.17,.09,k.y-g.y));
          brown=mix(brown,vec3(.62,.27,.11),.75*ON(ell(k-g-vec2(0.,-.115*o),vec2(.09,.06))));
          brown=mix(brown,dark,ON(ell(k-g-vec2(0.,.02),vec2(.075,.105*o))));
          c=mix(c,brown,ON(max(white,iris)));
          vec2 h=vec2(a-s*.48,b+.15)/EYE-vec2(vFx.z,vFx.w)*.03;
          c=mix(c,vec3(1.),ON(ell(h-vec2(-.052,.1*o),vec2(.052,.06*o))));
          c=mix(c,vec3(1.),.92*ON(ell(h-vec2(.06,-.1*o),vec2(.028,.032*o))));
          float lash=max(ell(k-vec2(.008,.012),vec2(.21,open+.03)),-ell(k-vec2(.0,-.036),vec2(.2,open+.022)));
          lash=max(lash,-k.y-.01);
          lash=min(lash,seg(k,vec2(.165,.13*o),vec2(.258,.19*o))-.014);
          lash=min(lash,seg(k,vec2(.185,.07*o),vec2(.268,.105*o))-.011);
          c=mix(c,dark*1.5,ON(lash));
        }else c=mix(c,dark*1.5,ON(max(abs(length(k-vec2(0.,.14))-.2)-.016,k.y+.0)));
        float tilt=mood>1.5&&mood<2.5?s*.07:0.;
        c=mix(c,vec3(.24,.085,.06),.85*ON(seg(k,vec2(-.07,.315-tilt),vec2(.09,.325+tilt))-.0115));
        vec2 m=vec2(a,b+.53);
        c=mix(c,vec3(.86,.42,.34),.5*ON(ell(vec2(a,b+.36),vec2(.026,.015))));
        if(mood<.5)c=mix(c,vec3(.36,.05,.06),ON(max(abs(length(m-vec2(0.,.12))-.135)-.0125,m.y-.052)));
        else if(mood<1.5){
          float lip=max(ell(m-vec2(0.,.045),vec2(.135,.165)),m.y-.055);
          c=mix(c,vec3(.30,.035,.045),ON(lip-.012));c=mix(c,vec3(.56,.055,.075),ON(lip));
          c=mix(c,vec3(.93,.27,.27),ON(max(lip,ell(m-vec2(0.,-.09),vec2(.085,.065)))));
        }else if(mood<2.5)c=mix(c,vec3(.45,.06,.08),ON(ell(m-vec2(.0,.0),vec2(.036,.043))));
        else c=mix(c,vec3(.36,.05,.06),ON(seg(m,vec2(-.055,.004),vec2(.055,.004))-.0125));
        return c;}
      // Fur and facial features share the curved surface, including in profile.
      vec3 kitten(vec3 cream, bool body) {
        vec3 p=normalize(vP), ginger=vec3(.97,.426,.136), stripe=vec3(.74,.229,.068);
        float w=clamp(length(fwidth(p))*.46,.003,.08);
        if(body) {
          float edge=p.y-.43+.17*cos(5.*p.z);
          vec3 coat=mix(cream,ginger,smoothstep(-w,w,edge));
          float bands=ell(vec2(abs(p.z)-.28,p.y-1.),vec2(.128,.40));
          return mix(coat,stripe,ON(bands));
        }
        float x=abs(p.x), y=p.y;
        float hairline=y-.46+.33*smoothstep(.14,.82,x)+.76*(1.-p.z);
        vec3 col=mix(cream,ginger,smoothstep(-w,w,hairline));
        float bars=min(ell(vec2(x,y-.94),vec2(.060,.31)),ell(vec2(x-.20,y-.90),vec2(.05,.23)));
        col=mix(col,stripe,ON(bars));
        if(p.z<.14)return col;
        vec3 ink=vec3(.083,.028,.038);
        vec2 a=vec2(x,y);
        col=mix(col,vec3(1.,.24,.30),.72*(1.-smoothstep(-.05,.045,ell(a-vec2(.61,-.26),vec2(.169,.104)))));
        col=mix(col,vec3(1.,.95,.83),ON(ell(a-vec2(.119,-.316),vec2(.201,.174))));
        vec2 eye=a-vec2(.372,-.04);
        float lid=vFx.x;
        if(lid<.78) {
          eye.y/=max(.20,1.-lid);
          float rim=ell(eye,vec2(.152,.204));
          vec3 iris=mix(ink,vec3(.63,.225,.075),smoothstep(.015,.205,-eye.y));
          iris=mix(iris,ink,ON(ell(eye-vec2(.0,.018),vec2(.114,.145))));
          iris=mix(iris,ink,smoothstep(-.029,-.015,rim));
          eye.x*=sign(p.x);
          iris=mix(iris,vec3(1.),max(ON(length(eye-vec2(-.047,.083))-.050),ON(length(eye-vec2(.058,-.060))-.022)));
          col=mix(col,iris,ON(rim));
        } else {
          col=mix(col,ink,ON(max(abs(length(eye+vec2(0.,.146))-.16)-.02,abs(eye.x)-.134)));
        }
        float mouth=vFx.y;
        col=mix(col,ink,ON(ell(a-vec2(0.,-.368),vec2(.072,.009+.109*mouth))));
        col=mix(col,vec3(1.,.24,.30),ON(ell(a-vec2(0.,-.393),vec2(.056,.048)))*mouth);
        float smile=max(abs(length(a-vec2(.085,-.265))-.087)-.014,y+.285);
        col=mix(col,ink,ON(min(smile,seg(a,vec2(0.,-.247),vec2(0.,-.306))-.014)));
        col=mix(col,vec3(.49,.098,.105),ON(ell(a-vec2(0.,-.217),vec2(.079,.054))));
        col=mix(col,vec3(1.,.55,.48),ON(length(a-vec2(.027,-.20))-.018));
        float dust=min(length(a-vec2(.55,-.38)),length(a-vec2(.64,-.355))+.016);
        return mix(col,vec3(.42,.168,.066),ON(dust-.051)*vFx.z);
      }
      void main(){
        // Negative glow encodes screen-door fading for opaque room instances.
        // Stable screen coordinates keep the depth buffer and avoid sorting.
        if (vFx.x < 0.) {
          float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
          if (noise >= 1. + vFx.x) discard;
        }
        float kind=floor(vMat.x*.5+.01);vec2 mt=vec2(vMat.x-kind*2.,vMat.y);vec3 base=vC;vec4 fx=vFx;fx.x=max(0.,fx.x);float soft=0.,hair=0.;
        vec3 n=normalize(vN),v=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
        if(kind>.5){
          vec2 fw=max(fwidth(vU),vec2(1e-4));
          if(kind<1.5){
            // Ca-rô tự nhòe về màu trung bình khi ô nhỏ hơn điểm ảnh, nên nhìn xa không nhấp nháy.
            vec2 t=abs(fract(vU)-.5)*2.,q=mix(smoothstep(.5-fw,.5+fw,t),vec2(.5),smoothstep(.35,.9,fw));
            base=mix(vec3(1.,.90,.84),vC,.12+.88*(q.x+q.y)*.5);soft=.6;
          }else if(kind<2.5){
            float s=sin(vU.x*6.283)*.5+sin(vU.x*12.566+1.3)*.32+sin(vU.x*25.133+.4)*.18,fade=1.-smoothstep(.12,.5,fw.x);
            base*=1.+s*.12*fade;hair=.5+.5*s*fade;
          }else if(kind<3.5){
            float x=vU.x*26.,y=vU.y*7.,fade=1.-smoothstep(.3,1.,fwidth(y)),e=sin(x*3.1416)*sin(y*3.1416);
            base*=1.+(sign(e)*.10+abs(e)*.16-.12)*fade;
          }else if(kind<4.5)soft=1.;
          else if(kind<5.5){base=drawn(vC);soft=1.;fx=vec4(0.);}
          else if(kind<6.5)soft=.7;
          else {base=kitten(vC,kind>7.5);soft=1.;fx=vec4(0.);}
        }
        vec3 L=normalize(vec3(-.36,.62,.70)*.45+vec3(v.x*.62-v.z*.2,.42,v.z*.62+v.x*.2)*.8);
        float d=max(dot(n,L),0.),gloss=1.-mt.x,f=1.-max(dot(n,v),0.);
        vec3 low=mix(vec3(.66,.50,.54),vec3(.86,.68,.66),soft);
        vec3 c=base*(mix(low,vec3(.76,.74,.73),n.y*.5+.5)+vec3(.44,.42,.39)*mix(d,d*.7+.24,soft*.6));
        vec3 r=reflect(-v,n);
        // Một khung cửa sổ sáng và trần nhà ấm, đủ để thủy tinh và kim loại bắt sáng.
        float win=smoothstep(.45,.6,r.y)*smoothstep(-.75,-.45,r.x)*smoothstep(.15,-.1,r.x)*(1.-soft)*(1.-step(1.5,kind)*step(kind,2.5));
        vec3 room=mix(vec3(.72,.45,.42),vec3(1.05,.98,.92),smoothstep(-.5,.7,r.y))+win*.5;
        c=mix(c,vC*room*1.12,mt.y*.75);
        c+=vec3(1.,.97,.93)*(win*gloss*gloss*.34+pow(max(dot(n,normalize(L+v)),0.),mix(8.,70.,gloss))*gloss*.42*(1.-soft)+f*f*f*gloss*.22);
        // Vải và da có viền sáng mềm; tóc có vành bóng chạy quanh đầu.
        c+=base*soft*f*f*.16;
        if(hair>0.){float h=dot(n,normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*.6+vec3(0.,.55,0.)));c+=(base*1.1+vec3(.12,.08,.07))*smoothstep(.17,.0,abs(h-.62+hair*.09))*.34;}
        c+=vec3(1.,.9,.72)*f*f*fx.x;
        float q=(vAt.x-fx.z)*.55+vAt.y-fx.w,e=(q+.35-fx.y*2.3)*6.;
        c+=vec3(1.,.98,.94)*exp(-e*e)*step(.001,fx.y)*.6;
        gl_FragColor=vec4(c,1.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb*12.92,1.055*pow(max(gl_FragColor.rgb,vec3(0.)),vec3(.41666))-.055,step(.0031308,gl_FragColor.rgb));
      }`,
  })
}
export interface Fx { glow: number; sweep: number; x: number; y: number }
const NONE: Fx = { glow: 0, sweep: 0, x: 0, y: 0 }

/** Chồng khối gộp lượt vẽ. Ghi lại từ đầu mỗi lần thay đổi, không cấp phát thêm. */
export class Pile {
  private batches = new Map<Geo, T.InstancedMesh>()
  private color = new T.Color()
  /** Số khối bị bỏ vì hết chỗ; phải luôn bằng 0. */
  dropped = 0
  constructor(kit: Kit, private scene: T.Object3D, private room: Partial<Record<Geo, number>>) {
    for (const g of GEOS) {
      const n = room[g]
      if (!n) continue
      const geometry = kit.solids[g].clone()
      geometry.setAttribute('aFx', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4))
      geometry.setAttribute('aMat', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2))
      const b = new T.InstancedMesh(geometry, kit.paint, n)
      b.frustumCulled = false; b.count = 0
      b.setColorAt(0, this.color)
      scene.add(b)
      this.batches.set(g, b)
    }
  }
  begin() { for (const b of this.batches.values()) b.count = 0 }
  add(geo: Geo, m: T.Matrix4, color: string, finish: Finish, fx: Fx = NONE, coverage = 1) {
    const b = this.batches.get(geo)
    if (!b || b.count >= this.room[geo]!) { this.dropped++; return }
    const i = b.count++
    b.setMatrixAt(i, m); b.setColorAt(i, this.color.set(color))
    ;(b.geometry.attributes.aFx as T.InstancedBufferAttribute).setXYZW(i, coverage < 1 ? coverage - 1 : fx.glow, fx.sweep, fx.x, fx.y)
    ;(b.geometry.attributes.aMat as T.InstancedBufferAttribute).setXY(i, FINISH[finish][0], FINISH[finish][1])
  }
  end() {
    for (const b of this.batches.values()) {
      b.visible = b.count > 0
      if (!b.count) continue
      b.instanceMatrix.needsUpdate = b.instanceColor!.needsUpdate = b.geometry.attributes.aFx.needsUpdate = b.geometry.attributes.aMat.needsUpdate = true
    }
  }
  /** Ẩn cả chồng mà không phải ghi lại. */
  show(v: boolean) { for (const b of this.batches.values()) b.visible = v && b.count > 0 }
  dispose() { for (const b of this.batches.values()) { this.scene.remove(b); b.geometry.dispose(); b.dispose() } }
}

/** Bóng mềm, quầng sáng và hình in phẳng, vẽ bằng công thức nên không cần ảnh. */
export type SoftKind = 'blob' | 'panel' | 'light' | 'ring'
const SOFT: SoftKind[] = ['blob', 'panel', 'light', 'ring']
export class Soft {
  private mesh: T.InstancedMesh
  private info: T.InstancedBufferAttribute
  private color = new T.Color()
  constructor(private scene: T.Object3D, private n: number, order = 1) {
    const g = new T.PlaneGeometry(1, 1)
    this.info = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2)
    g.setAttribute('aSoft', this.info)
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute vec2 aSoft;varying vec2 vUv;varying vec2 vS;varying vec3 vC;void main(){vUv=uv*2.-1.;vS=aSoft;vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv;varying vec2 vS;varying vec3 vC;void main(){float d=length(vUv),a;
        if(vS.y<.5)a=smoothstep(1.,.1,d);
        else if(vS.y<1.5){vec2 q=max(abs(vUv)-.55,0.)/.45;a=smoothstep(1.,.55,length(q));}
        else if(vS.y<2.5)a=pow(max(0.,vUv.y*.5+.5),2.2)*smoothstep(1.,.8,abs(vUv.x));
        else a=smoothstep(1.,.94,d)*smoothstep(.78,.86,d);
        gl_FragColor=vec4(vC,a*vS.x);
        gl_FragColor.rgb=mix(gl_FragColor.rgb*12.92,1.055*pow(max(gl_FragColor.rgb,vec3(0.)),vec3(.41666))-.055,step(.0031308,gl_FragColor.rgb));
        }`,
    })
    this.mesh = new T.InstancedMesh(g, m, n)
    this.mesh.setColorAt(0, this.color)
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.count = 0
    scene.add(this.mesh)
  }
  begin() { this.mesh.count = 0 }
  add(kind: SoftKind, m: T.Matrix4, color: string, alpha: number) {
    if (this.mesh.count >= this.n) return
    const i = this.mesh.count++
    this.mesh.setMatrixAt(i, m); this.mesh.setColorAt(i, this.color.set(color)); this.info.setXY(i, alpha, SOFT.indexOf(kind))
  }
  end() { this.mesh.visible = this.mesh.count > 0; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = this.info.needsUpdate = true }
  show(v: boolean) { this.mesh.visible = v && this.mesh.count > 0 }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); this.mesh.dispose() }
}

export interface Kit { solids: Record<Geo, T.BufferGeometry>; paint: T.ShaderMaterial; dispose(): void }
export function makeKit(): Kit {
  const kit: Kit = { solids: solids(), paint: paint(), dispose() { Object.values(kit.solids).forEach((g) => g.dispose()); kit.paint.dispose() } }
  return kit
}
/** Đo nhịp khung hình và tự đổi nấc tải; ngưỡng lên và xuống khác nhau để không nhấp nháy. */
export class Pace {
  static DPR = [1.75, 1.35, 1, 0.85]
  level = 0
  gaps: number[] = []
  private sum = 0; private count = 0; private bad = 0; private good = 0
  constructor(private change: () => void) {}
  get dpr() { return Math.min(devicePixelRatio, Pace.DPR[this.level]) }
  add(gap: number) {
    if (gap > 500) return
    this.gaps.push(gap)
    if (this.gaps.length > 1200) this.gaps.shift()
    this.sum += gap
    if (++this.count < 60) return
    const mean = this.sum / this.count
    this.sum = this.count = 0
    this.bad = mean > 22 ? this.bad + 1 : 0
    this.good = mean < 17.6 ? this.good + 1 : 0
    if (this.bad >= 2 && this.level < 3) this.shift(1)
    else if (this.good >= 15 && this.level > 0) this.shift(-1)
  }
  private shift(by: number) { this.level += by; this.bad = this.good = 0; this.change() }
  stats(r: T.WebGLRenderer) {
    const s = [...this.gaps].sort((a, b) => a - b), at = (q: number) => s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0
    return { frames: s.length, p50: at(0.5), p95: at(0.95), slow: s.filter((g) => g > 34).length, level: this.level, calls: r.info.render.calls, geometries: r.info.memory.geometries, textures: r.info.memory.textures }
  }
}
export type Stats = ReturnType<Pace['stats']>
