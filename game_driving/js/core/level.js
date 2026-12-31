import { box2, outDist, outline, overlap, ringEdges, segDist } from "./geometry.js";
import { CARS, D2R, ackermann, bodyPoly, mirrorPolys, rect, toLocal, toWorld } from "./vehicle.js";
import { courseDecals } from "../levels/course/decals.js";
import { G, car, level } from "../state.js";

// Vật cản mà xe đang chạm: số thứ tự trong level.solids, -1 là không chạm. level.solidOf cho biết đó là gì
function hitIndex(level, car, p) {
  const parts = [bodyPoly(car, p), ...mirrorPolys(car, p)];
  return level.solids.findIndex(o => parts.some(q => overlap(q, o)));
}
const collides = (level, car, p) => hitIndex(level, car, p) >= 0;
// Xe nằm trọn trong ô đích và đúng hướng?
function inTarget(level, car, p) {
  if (!level.target) return false;
  const t = level.target, a = t.a*D2R, c = Math.cos(a), s = Math.sin(a);
  const err = Math.atan2(Math.sin(p.h - a), Math.cos(p.h - a));
  if (Math.abs(err) > t.tol*D2R) return false;
  return bodyPoly(car, p).every(([x,y]) => {
    const dx = x - t.x, dy = y - t.y;
    return Math.abs(dx*c + dy*s) <= t.len/2 && Math.abs(-dx*s + dy*c) <= t.wid/2;
  });
}

// Vị trí xuất phát: (cx, cy) là tâm thân xe, a = hướng đầu xe (độ)
function startPose(level, car) {
  const s = level.start, h = s.a*D2R, off = car.L/2 - car.ro;
  return { x:s.cx - off*Math.cos(h), y:s.cy - off*Math.sin(h), h };
}
const walls = (w, h) => [rect(w/2,-0.25,0,w+1,0.5), rect(w/2,h+0.25,0,w+1,0.5), rect(-0.25,h/2,90,h+1,0.5), rect(w+0.25,h/2,90,h+1,0.5)];
// Hai vạch dọc + vạch đáy của một ô (cửa ô để trống)
function bayLines(cx, cy, a, len, wid, openSide) {
  const [A,B,C,D] = rect(cx, cy, a, len, wid);  // A: đuôi-trái, B: đầu-trái, C: đầu-phải, D: đuôi-phải
  return openSide === "left" ? [[B,C],[C,D],[D,A]] : [[A,B],[C,D],[D,A]];
}
const DIVIDER = 0.15;       // bề rộng vạch liền giữa hai làn ngược chiều (m)
const PAINT = ["#eef0f2","#23262b","#b9c2cc","#2f5d8a","#eef0f2","#6b7078"];

function makeLevel(o) {
  const lv = { w:20, h:14, cars:[], lines:[], curbs:[], touch:[], labels:[], ...o };
  lv.cars.forEach((c, i) => { c.color ||= PAINT[i % PAINT.length]; c.spec ||= CARS.sedan; });
  if (lv.region && !lv.shape) { lv.lines = lv.edges = outline(lv.region, 0.05); lv.laneMarks = []; lv.kerbs = outline(lv.region, 0.3); lv.touch = []; }
  // Sa hình: đường viền có sẵn; phần tử thứ ba của mỗi vạch là bề rộng
  if (lv.shape) {
    lv.dividers = lv.shape.dividers.flatMap(p => p.slice(1).map((b, i) => [p[i], b, DIVIDER]));
    // edges: vạch mép đường (vàng); laneMarks: vạch giữa các làn (trắng), vạch đứt được phép đè
    lv.edges = ringEdges(lv.shape.lines); lv.laneMarks = [...lv.dividers, ...lv.shape.dashes.map(([a, b]) => [a, b, DIVIDER])];
    lv.lines = [...lv.edges, ...lv.laneMarks];
    lv.kerbs = ringEdges(lv.shape.kerbs);
    lv.grass = [box2(0, 0, lv.w, lv.h), ...lv.shape.kerbs];     // cỏ: cả sân trừ phần trong bó vỉa
  }
  lv.decals = lv.course ? courseDecals(lv) : lv.decals || [];
  lv.solids = [...walls(lv.w, lv.h), ...lv.curbs, ...(lv.buildings || []).map(b => box2(b.x0, b.y0, b.x1, b.y1)), ...lv.cars.flatMap(c => {
    const p = startPose({ start:c }, c.spec);
    return [bodyPoly(c.spec, p), ...mirrorPolys(c.spec, p)];
  })];
  // Cùng thứ tự với solids: xe nào thì ghi tên xe đó, còn lại là tường hoặc bó vỉa
  lv.solidOf = [...Array(4).fill({ kind:"wall", name:"tường quanh sân" }), ...lv.curbs.map(() => ({ kind:"wall", name:"bó vỉa" })), ...(lv.buildings || []).map(() => ({ kind:"wall", name:"nhà" })),
    ...lv.cars.flatMap(c => Array(1 + mirrorPolys(c.spec, startPose({ start:c }, c.spec)).length).fill({ kind:"car", name:c.spec.name }))];
  return lv;
}
/* ===== Kích thước sa hình theo QCVN 15:2026/BCA (hạng B), tính từ xe sát hạch =====
   a: dài xe, b: rộng xe, B1: bề rộng bánh sau bên phụ. Số đo là khoảng trống giữa hai vạch giới hạn. */
function dims(car) {
  const a = car.L, b = car.W;
  const d = { Bv:2.2*b, Lv:2*a, Sv:1.5*a, Bvb:car.tyre+0.2, Rn:car.turn+1.2, Ld:a+1, Rd:b+0.6, Ed:1.2*a, Lg:1.5*a, Rg:1.25*b };
  d.Rtr = d.Rn - d.Bv; d.Sqc = d.Rn + d.Rtr; d.Rm = (d.Rn + d.Rtr)/2;
  return d;
}

// Mức độ bánh xe ra ngoài vùng: lớn nhất trên các điểm tiếp đất
function wheelOut(level, car, p, d) {
  if (!level.region) return 0;
  const [dl, dr] = ackermann(car, d), t = car.tr/2, hw = car.tyre/2;
  let m = 0;
  for (const [u,v,a] of [[0,-t,0],[0,t,0],[car.wb,-t,dl],[car.wb,t,dr]]) {
    const [x,y] = toWorld(p, u, v), w = { x, y, h:p.h+a };
    for (const [du,dv] of [[-0.1,-hw],[0.1,-hw],[0.1,hw],[-0.1,hw]]) m = Math.max(m, outDist(level.region, ...toWorld(w, du, dv)));
    // vạch giữa hai làn: đè lên là lỗi đè vạch, nhưng không phải leo vỉa
    if (m < 0.05 && level.dividers?.some(([a, b]) => segDist(x, y, a, b) < DIVIDER/2 + hw)) m = 0.05;
  }
  return m;
}
// Độ cao mặt đường (chỉ đoạn dốc nhô lên)
function heightAt(L, x, y) {
  const h = L.hill;
  if (!h) return 0;
  const [u, v] = toLocal(h, x, y), len = 2*h.up + h.top;
  if (Math.abs(v) > h.half + 0.5) return 0;
  return u <= 0 || u >= len ? 0 : h.rise * Math.min(1, u/h.up, (len-u)/h.up);
}
function updateAttitude() {
  const [fx,fy] = toWorld(G.p, car.wb, 0);
  G.z = heightAt(level, G.p.x, G.p.y); G.pitch = Math.atan2(heightAt(level, fx, fy) - G.z, car.wb);
}

export { collides, hitIndex, inTarget, startPose, walls, bayLines, PAINT, makeLevel, dims, wheelOut, heightAt, updateAttitude };
