import { trapezoids } from "../core/geometry.js";
import { heightAt } from "../core/level.js";
import { toWorld } from "../core/vehicle.js";
import { HILL, ZONES } from "../levels/course/decals.js";
import { EDGE, edgeStrips, kerbBlocks, underKerb } from "../render/ground.js";

/* --- Đường theo vùng (bài sát hạch), có dốc --- */
function buildRoads(m, L) {
  const at = (q, lift) => [q[0], heightAt(L, q[0], q[1]) + lift, q[1]];
  m.use("asphalt", 0);
  for (const q of L.region.polys) m.flat(underKerb(q), -0.006, "#ffffff");
  if (L.shape) {
    m.flat([[0,0],[L.w,0],[L.w,L.h],[0,L.h]], -0.015, "#e6e8ec");     // nền sân trải nhựa
    m.use("grass", 0); for (const q of trapezoids(L.grass)) m.flat(q, 0.12, "#d9dacb");
    m.use("asphalt", 0); for (const z of L.shape.zones) for (const q of trapezoids(z.rings)) m.flat(q, 0.003, ZONES[z.cls]);
  }
  // Sơn mặt đường
  for (const d of L.decals) {
    const [A,B,C,D] = d.pts, len = Math.hypot(B[0]-A[0], B[1]-A[1]), k = Math.max(1, Math.ceil(len/1));
    const mix = (p, q, t) => [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t], lift = d.c === HILL.ramp || d.c === HILL.top ? 0.002 : 0.006;
    m.use("concrete", 0);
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
  for (const [a,b,w] of L.laneMarks) band(a, b, w || 0.1, 0.008, 0.009, "#ffffff");
  for (const s of edgeStrips(L)) for (let i = 1; i < s.length; i++) m.quad(at(s[i-1][0],0.009), at(s[i][0],0.009), at(s[i][1],0.009), at(s[i-1][1],0.009), EDGE);
  // Bó vỉa đỏ trắng, mép trên vát nhẹ
  const mix = (p, q, t) => [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t];
  for (const { c, q } of kerbBlocks(L)) for (let i = 1; i < q.length; i++) {
    const row = ([a, b]) => [at(a,0), at(a,0.12), at(mix(a,b,0.12),0.15), at(mix(a,b,0.88),0.15), at(b,0.12), at(b,-0.03)], A = row(q[i-1]), B = row(q[i]);
    for (let k = 1; k < A.length; k++) m.quad(A[k-1], B[k-1], B[k], A[k], c);
  }
  if (L.hill) buildBridge(m, L.hill);
}

/* Cầu dốc: tường chắn xây đá hai bên, gờ sơn đỏ trắng, trụ đỏ và lan can trắng.
   u: dọc theo cầu từ chân dốc, v: ngang, z: cao so với mặt cầu tại u */
function buildBridge(m, h) {
  const len = 2*h.up + h.top, deck = u => h.rise * Math.max(0, Math.min(1, u/h.up, (len-u)/h.up));
  const P = (u, v, z) => { const q = toWorld(h, u, v); return [q[0], z, q[1]]; };
  for (const s of [-1, 1]) {
    const wall = s*(h.half + 0.5), v0 = s*(h.half + 0.2), v1 = wall;
    // Tường đá: từng viên so le, viên trên cùng cắt theo độ dốc
    m.use("concrete", 0);
    const STONE = ["#8f8778","#9d9586","#a69e8f","#857d70","#979081"], RH = 0.25, RL = 0.55;
    for (let r = 0; r*RH < h.rise; r++) for (let k = -1; k*RL < len; k++) {
      const start = (k + (r%2)/2)*RL, a = Math.max(0, start), b = Math.min(len, start + RL), z0 = r*RH;
      if (b - a < 0.05) continue;
      const ca = Math.max(z0, Math.min(z0+RH, deck(a))), cb = Math.max(z0, Math.min(z0+RH, deck(b)));
      if (Math.max(ca, cb) - z0 < 0.01) continue;
      const g = 0.012, w = wall + s*0.012;
      m.quad(P(a,wall,z0), P(b,wall,z0), P(b,wall,cb), P(a,wall,ca), "#6d675d");       // mạch vữa
      m.quad(P(a+g,w,z0+g), P(b-g,w,z0+g), P(b-g,w,Math.max(z0+g,cb-g)), P(a+g,w,Math.max(z0+g,ca-g)), STONE[(k*7 + r*3 + 70)%5]);
    }
    // Thanh chạy dọc cầu, tiết diện chữ nhật, bám theo độ dốc
    const bar = (a, b, w0, w1, z0, z1, col) => {
      const A = deck(a), B = deck(b);
      m.quad(P(a,w0,A+z1), P(b,w0,B+z1), P(b,w1,B+z1), P(a,w1,A+z1), col);
      for (const w of [w0, w1]) m.quad(P(a,w,A+z0), P(b,w,B+z0), P(b,w,B+z1), P(a,w,A+z1), col);
      for (const [u, z] of [[a, A], [b, B]]) m.quad(P(u,w0,z+z0), P(u,w1,z+z0), P(u,w1,z+z1), P(u,w0,z+z1), col);
    };
    for (let u = 0; u < len; u++) bar(u, u+1, v0, v1, 0, 0.3, u%2 ? "#f3f1ec" : "#d0353a");                       // gờ đỏ trắng
    const mid = (v0+v1)/2, STEP = 2;
    m.use("white", 0.35);
    for (let u = 0; u <= len; u += STEP) {
      const a = Math.max(0, u-0.09), b = Math.min(len, u+0.09);
      bar(a, b, mid-0.09, mid+0.09, 0.3, 1.12, "#c3262c"); bar(Math.max(0, a-0.02), Math.min(len, b+0.02), mid-0.11, mid+0.11, 1.12, 1.17, "#a91f25");
      if (u === len) break;
      for (const z of [0.42, 0.98]) bar(u+0.09, u+STEP-0.09, mid-0.02, mid+0.02, z, z+0.04, "#f4f5f6");           // lan can
      for (let k = 1; k < 9; k++) { const w = u + k*STEP/9; bar(w-0.012, w+0.012, mid-0.012, mid+0.012, 0.46, 0.98, "#eceeef"); }
    }
  }
}

export { buildRoads };
