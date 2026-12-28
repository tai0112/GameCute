import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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
  return { ball: new T.SphereGeometry(0.5, 16, 11), bead: new T.SphereGeometry(0.5, 8, 6), box: new RoundedBoxGeometry(1, 1, 1, 2, 0.12), slab: new T.BoxGeometry(1, 1, 1), tube, cone, slant, heart: flat(h, 0.09), star: flat(st, 0.07), pill: new T.CapsuleGeometry(0.25, 0.5, 5, 14).scale(2, 1, 2), bell, torus: new T.TorusGeometry(0.44, 0.06, 7, 26).rotateX(Math.PI / 2).scale(1, 8.3, 1), dome, tip }
}

/**
 * Một bộ tô cho mọi khối: ánh sáng dịu, điểm sáng giả lập và phản chiếu giả theo hướng nhìn.
 * Không đọc ảnh môi trường nên nhẹ hơn hẳn vật liệu PBR, điện thoại yếu vẫn vẽ kịp.
 */
export function paint(color?: string) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color ?? '#ffffff') } },
    vertexShader: `uniform vec3 tint;varying vec3 vN;varying vec3 vC;varying vec3 vAt;varying vec4 vFx;varying vec2 vMat;
      #ifdef USE_INSTANCING
      attribute vec4 aFx;attribute vec2 aMat;
      #endif
      void main(){
        #ifdef USE_INSTANCING
        mat4 m=modelMatrix*instanceMatrix;vFx=aFx;vMat=aMat;vC=instanceColor;
        #else
        mat4 m=modelMatrix;vFx=vec4(0.);vMat=vec2(.7,0.);vC=tint;
        #endif
        vec4 w=m*vec4(position,1.);vAt=w.xyz;
        vec3 k=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));
        vN=mat3(m)*(normal/max(k,vec3(1e-8)));
        gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN;varying vec3 vC;varying vec3 vAt;varying vec4 vFx;varying vec2 vMat;
      void main(){
        vec3 n=normalize(vN),v=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
        vec3 L=normalize(vec3(-.36,.62,.70)*.45+vec3(v.x*.62-v.z*.2,.42,v.z*.62+v.x*.2)*.8);
        float d=max(dot(n,L),0.),gloss=1.-vMat.x,f=1.-max(dot(n,v),0.);
        vec3 c=vC*(mix(vec3(.66,.50,.54),vec3(.76,.74,.73),n.y*.5+.5)+vec3(.44,.42,.39)*d);
        vec3 r=reflect(-v,n);
        // Một khung cửa sổ sáng và trần nhà ấm, đủ để thủy tinh và kim loại bắt sáng.
        float win=smoothstep(.45,.6,r.y)*smoothstep(-.75,-.45,r.x)*smoothstep(.15,-.1,r.x);
        vec3 room=mix(vec3(.72,.45,.42),vec3(1.05,.98,.92),smoothstep(-.5,.7,r.y))+win*.5;
        c=mix(c,vC*room*1.12,vMat.y*.75);
        c+=vec3(1.,.97,.93)*(win*gloss*gloss*.34+pow(max(dot(n,normalize(L+v)),0.),mix(8.,70.,gloss))*gloss*.42+f*f*f*gloss*.22);
        c+=vec3(1.,.9,.72)*f*f*vFx.x;
        float q=(vAt.x-vFx.z)*.55+vAt.y-vFx.w,e=(q+.35-vFx.y*2.3)*6.;
        c+=vec3(1.,.98,.94)*exp(-e*e)*step(.001,vFx.y)*.6;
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
  add(geo: Geo, m: T.Matrix4, color: string, finish: Finish, fx: Fx = NONE) {
    const b = this.batches.get(geo)
    if (!b || b.count >= this.room[geo]!) { this.dropped++; return }
    const i = b.count++
    b.setMatrixAt(i, m); b.setColorAt(i, this.color.set(color))
    ;(b.geometry.attributes.aFx as T.InstancedBufferAttribute).setXYZW(i, fx.glow, fx.sweep, fx.x, fx.y)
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
  static DPR = [1.75, 1.35, 1, 1]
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
