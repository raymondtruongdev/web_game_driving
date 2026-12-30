import { cabin } from "./car.js";
import { V3 } from "./mesh.js";
import { frustum, matMul, viewMat } from "./renderer.js";
import { G, car } from "../state.js";
import { $ } from "../ui/dom.js";

/* --- Gương --- */
/* Hai gương hông canh như khi chỉnh trên xe thật để căn bánh với vạch và bó vỉa:
   - ngang: sườn xe mình chiếm khoảng 1/5 phía trong, còn lại là phần đường bên cạnh;
   - dọc: chỗ bánh sau chạm đất nằm gần mép dưới, chân trời gần mép trên.
   Toạ độ trên gương: ngang 0 = giữa, 1 = mép trong; dọc -1 = mép dưới, 1 = mép trên. */
const MIRROR_FLANK = 0.6, MIRROR_WHEEL = -0.72, MIRROR_WHEEL_REVERSE = -0.3;   // số cuối: khi bật "Gương cụp xuống khi lùi"
const MIRROR_VIEW = 25*Math.PI/180;      // nửa góc nhìn ngang, bằng nhau ở hai gương (gương lồi)
let sideCache = null, sideKey = "";
function mirrorDefs() {
  const C = cabin(car), w = car.W/2, mu = C.cowl-0.25, wheelY = $("cbTilt").checked && G.dir < 0 ? MIRROR_WHEEL_REVERSE : MIRROR_WHEEL;
  const key = [car.name, wheelY].join("|");
  if (key !== sideKey) {                  // gương gắn cứng trên xe: chỉ canh lại khi đổi xe hoặc cụp gương
    sideKey = key;
    sideCache = [
      { id:"mL", tex:"mirL", s:-1, c:[mu, C.belt+0.095, -w-0.14], w:0.22, h:0.165 },
      { id:"mR", tex:"mirR", s:1,  c:[mu, C.belt+0.095,  w+0.14], w:0.22, h:0.165 },
    ].map(d => aimSide(C, d, w, wheelY));
  }
  return [...sideCache, aimMirror(C.eye, { id:"mC", tex:"mirC", s:0, c:[C.roofF+0.04, C.roof-0.13, 0], dir:[-1, -0.06, 0], w:0.25, h:0.082, k:1.2 })];
}
// Vị trí của một điểm (hệ xe) trên mặt gương
function onMirror(E, d, p) {
  const m = mirrorCamera(E, d).vp, [x, y, q] = [0,1,3].map(r => m[r]*p[0] + m[4+r]*p[1] + m[8+r]*p[2] + m[12+r]);
  return [-d.s*x/q, y/q];
}
function aimSide(C, d, w, wheelY) {
  const flank = [0, C.belt-0.3, d.s*w], wheel = [0, 0, d.s*w];
  const bisect = (lo, hi, set, over) => { for (let i = 0; i < 18; i++) { const v = (lo+hi)/2; set(v); aimMirror(C.eye, d); if (over()) hi = v; else lo = v; } };
  d.dir = [-1, -0.2, 0];
  for (let i = 0; i < 6; i++) {           // xoay ngang, cụp dọc và độ lồi ảnh hưởng lẫn nhau nên lặp vài lượt
    aimMirror(C.eye, d);
    d.k = Math.tan(MIRROR_VIEW)*V3.dot(V3.sub(C.eye, d.c), d.n)/(d.w/2);
    bisect(-0.6, 0.8, v => d.dir[2] = d.s*v, () => onMirror(C.eye, d, flank)[0] > MIRROR_FLANK);
    bisect(-0.9, 0.2, v => d.dir[1] = v, () => onMirror(C.eye, d, wheel)[1] < wheelY);
  }
  return aimMirror(C.eye, d);
}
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

export { mirrorDefs, onMirror, aimMirror, mirrorCamera, buildMirror };
