import { cabin } from "./car.js";
import { V3 } from "./mesh.js";
import { frustum, matMul, viewMat } from "./renderer.js";
import { G, car } from "../state.js";
import { $ } from "../ui/dom.js";

/* --- Gương --- */
function mirrorDefs() {
  const C = cabin(car), w = car.W/2, mu = C.cowl-0.25, tilt = $("cbTilt").checked && G.dir < 0 ? -0.34 : -0.11;
  return [
    { id:"mL", tex:"mirL", s:-1, c:[mu, C.belt+0.085, -w-0.14], dir:[-1, tilt, 0], w:0.21, h:0.14, k:2.2 },
    { id:"mR", tex:"mirR", s:1,  c:[mu, C.belt+0.085,  w+0.14], dir:[-1, tilt, 0], w:0.21, h:0.14, k:3.1 },
    { id:"mC", tex:"mirC", s:0,  c:[C.roofF+0.04, C.roof-0.13, 0], dir:[-1, -0.06, 0], w:0.25, h:0.082, k:1.2 },
  ].map(d => {
    if (d.s) {
      /* Canh gương như khi chỉnh trên xe thật: sườn xe mình (chỗ bánh sau) nằm ở khoảng 1/5 phía trong,
         để thấy được khe hở giữa thân xe và vật bên cạnh. Tìm góc xoay ngang bằng chia đôi. */
      const flank = [0, C.belt-0.3, d.s*w];
      let lo = -0.45, hi = 0.45;
      for (let i = 0; i < 18; i++) {
        const out = (lo+hi)/2;
        d.dir[2] = d.s*out; aimMirror(C.eye, d);
        const m = mirrorCamera(C.eye, d).vp, x = m[0]*flank[0]+m[4]*flank[1]+m[8]*flank[2]+m[12], q = m[3]*flank[0]+m[7]*flank[1]+m[11]*flank[2]+m[15];
        if (-d.s*x/q > MIRROR_FLANK) hi = out; else lo = out;
      }
    }
    return aimMirror(C.eye, d);
  });
}
const MIRROR_FLANK = 0.4;   // vị trí sườn xe trên gương: 0 = giữa, 1 = mép trong
function aimMirror(eye, d) {
  d.n = V3.norm(V3.add(V3.norm(V3.sub(eye,d.c)), V3.norm(d.dir)));
  d.up = V3.norm(V3.sub([0,1,0], V3.mul(d.n, d.n[1]))); d.right = V3.cross(d.n, d.up);
  return d;
}
/* Gương phẳng: phản xạ vị trí mắt qua mặt gương rồi nhìn xuyên qua khung gương. k > 1 mở rộng
   trường nhìn (xấp xỉ gương lồi). Mặt phẳng cắt gần trùng mặt gương nên vỏ gương không lọt vào. */
function mirrorCamera(E, d) {
  const { c:C, n, up, right, w, h, k } = d;
  const refl = V3.sub(E, V3.mul(n, 2*V3.dot(V3.sub(E,C), n)));
  const eye = V3.add(C, V3.mul(V3.sub(refl,C), 1/k));
  const to = V3.sub(C, eye), near = V3.dot(to, n) + 0.004, x = V3.dot(to, right), y = V3.dot(to, up);
  const P = frustum(x-w/2, x+w/2, y-h/2, y+h/2, near, 300);
  P[0] = -P[0]; P[8] = -P[8];   // lật trái–phải như ảnh trong gương
  return { vp:matMul(P, viewMat(eye, n, up)), eye };
}
// Mặt kính + vỏ gương, đặt đúng chỗ trên xe
function buildMirror(m, d, spec) {
  const C = cabin(spec), { c, n, up, right, w, h } = d;
  const at = (x, y, z) => V3.add(c, V3.add(V3.mul(right,x), V3.add(V3.mul(up,y), V3.mul(n,z))));
  const outline = (hw, hh, z) => Array.from({length:28}, (_,i) => { const a = i/28*2*Math.PI, x = Math.cos(a), y = Math.sin(a);
    return at(Math.sign(x)*Math.pow(Math.abs(x),0.45)*hw, Math.sign(y)*Math.pow(Math.abs(y),0.45)*hh, z); });
  const glass = outline(w/2, h/2, 0.001);
  const uv = p => { const q = V3.sub(p,c); return [0.5 - V3.dot(q,right)/w, 0.5 + V3.dot(q,up)/h]; };
  m.use(d.tex, -1);
  for (let i = 0; i < 28; i++) { const a = glass[i], b = glass[(i+1)%28], o = at(0,0,0.001); m.tri(o,a,b,"#e6ebf0",[uv(o),uv(a),uv(b)]); }
  m.use("white", -2).loft([outline(w/2,h/2,0), outline(w/2+0.01,h/2+0.01,0)], "#08090a", true);
  if (d.s) {
    const col = "#d8432d";
    m.use("white", 0.9).loft([outline(w/2+0.01,h/2+0.01,-0.002), outline(w/2+0.026,h/2+0.024,-0.015), outline(w/2+0.022,h/2+0.02,-0.065), outline(w/2-0.03,h/2-0.025,-0.095), outline(0.004,0.004,-0.102)], col, true);
    m.use("white", 0.3).tube([at(d.s*0.01,-h/2-0.02,-0.05), [c[0]+0.04, C.belt-0.02, d.s*(spec.W/2-0.03)]], 0.026, "#141518", 8);
  } else {
    m.use("white", 0.4).loft([outline(w/2+0.01,h/2+0.01,-0.002), outline(w/2+0.014,h/2+0.014,-0.02), outline(w/2-0.02,h/2-0.012,-0.04), outline(0.004,0.004,-0.042)], "#15161a", true);
    m.tube([at(0,0.02,-0.04), [C.roofF+0.06, C.roof-0.0, 0]], 0.011, "#111214", 8);
  }
}

export { mirrorDefs, MIRROR_FLANK, aimMirror, mirrorCamera, buildMirror };
