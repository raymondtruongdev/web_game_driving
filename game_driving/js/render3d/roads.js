import { trapezoids } from "../core/geometry.js";
import { heightAt } from "../core/level.js";
import { toWorld } from "../core/vehicle.js";
import { ZONES } from "../levels/course/decals.js";

/* --- Đường theo vùng (bài sát hạch), có dốc --- */
function buildRoads(m, L) {
  const at = (q, lift) => [q[0], heightAt(L, q[0], q[1]) + lift, q[1]];
  m.use("asphalt", 0);
  for (const q of L.region.polys) m.flat(q, -0.006, "#ffffff");
  if (L.shape) {
    m.flat([[0,0],[L.w,0],[L.w,L.h],[0,L.h]], -0.015, "#e6e8ec");     // nền sân trải nhựa
    m.use("grass", 0); for (const q of trapezoids(L.grass)) m.flat(q, 0.12, "#ffffff");
    m.use("asphalt", 0); for (const z of L.shape.zones) for (const q of trapezoids(z.rings)) m.flat(q, 0.003, ZONES[z.cls]);
  }
  // Sơn mặt đường
  for (const d of L.decals) {
    const [A,B,C,D] = d.pts, len = Math.hypot(B[0]-A[0], B[1]-A[1]), k = Math.max(1, Math.ceil(len/1));
    const mix = (p, q, t) => [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t], lift = d.c === "#b08d5c" || d.c === "#c4a878" ? 0.002 : 0.006;
    m.use(lift < 0.004 ? "asphalt" : "concrete", 0);
    for (let i = 0; i < k; i++) m.quad(at(mix(A,B,i/k),lift), at(mix(A,B,(i+1)/k),lift), at(mix(D,C,(i+1)/k),lift), at(mix(D,C,i/k),lift), d.c);
  }
  // Vạch giới hạn và bó vỉa
  const side = (a, b, w) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [-(b[1]-a[1])/l*w/2, (b[0]-a[0])/l*w/2]; };
  const band = (a, b, w, lo, hi, col) => {
    const o = side(a, b, w), p = [[a[0]+o[0],a[1]+o[1]], [b[0]+o[0],b[1]+o[1]], [b[0]-o[0],b[1]-o[1]], [a[0]-o[0],a[1]-o[1]]];
    m.quad(...p.map(q => at(q, hi)), col);
    if (hi - lo > 0.05) for (const [i,j] of [[0,1],[3,2]]) m.quad(at(p[i],lo), at(p[j],lo), at(p[j],hi), at(p[i],hi), col);
  };
  m.use("concrete", 0);
  for (const [a,b,w] of L.lines) band(a, b, w || 0.1, 0.008, 0.009, "#ffffff");     // QCVN 15: vạch giới hạn trắng, rộng 0,1 m
  for (const [a,b] of L.kerbs) band(a, b, 0.2, 0, 0.15, "#d9d6cc");
  // Thân dốc: hai tường bên
  if (L.hill) for (const sd of [-1,1]) for (let u = 0; u < 2*L.hill.up + L.hill.top; u++) {
    const a = toWorld(L.hill, u, sd*(L.hill.half+0.4)), b = toWorld(L.hill, u+1, sd*(L.hill.half+0.4));
    m.quad([a[0],0,a[1]], [b[0],0,b[1]], [b[0],heightAt(L, ...toWorld(L.hill, u+1, 0)),b[1]], [a[0],heightAt(L, ...toWorld(L.hill, u, 0)),a[1]], "#b9b5aa");
  }
}

export { buildRoads };
