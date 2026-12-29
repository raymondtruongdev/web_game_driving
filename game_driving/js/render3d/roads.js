import { heightAt } from "../core/level.js";
import { toWorld } from "../core/vehicle.js";

/* --- Đường theo vùng (bài sát hạch), có dốc --- */
function buildRoads(m, L) {
  const at = (q, lift) => [q[0], heightAt(L, q[0], q[1]) + lift, q[1]];
  m.use("asphalt", 0);
  for (const s of L.region.strips) {
    const w = s.half + 0.25;
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i-1], b = s.pts[i], len = Math.hypot(b[0]-a[0], b[1]-a[1]);
      if (len < 1e-6) continue;
      const n = [-(b[1]-a[1])/len*w, (b[0]-a[0])/len*w], k = Math.ceil(len/1);
      for (let j = 0; j < k; j++) {
        const P = t => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t], p = P(j/k), q = P((j+1)/k), h0 = heightAt(L, ...p) - 0.006, h1 = heightAt(L, ...q) - 0.006;
        m.quad([p[0]+n[0],h0,p[1]+n[1]], [q[0]+n[0],h1,q[1]+n[1]], [q[0]-n[0],h1,q[1]-n[1]], [p[0]-n[0],h0,p[1]-n[1]], "#ffffff");
      }
    }
    for (const q of s.pts) m.flat(Array.from({length:12}, (_,i) => [q[0]+w*Math.cos(i*Math.PI/6), q[1]+w*Math.sin(i*Math.PI/6)]), heightAt(L, ...q) - 0.007, "#ffffff");
  }
  for (const q of L.region.polys) m.flat(q, -0.006, "#ffffff");
  if (L.islands) {
    m.flat([[0,0],[L.w,0],[L.w,L.h],[0,L.h]], -0.015, "#e6e8ec");     // nền sân trải nhựa
    m.use("grass", 0); for (const q of L.islands.polys) m.flat(q, 0.12, "#ffffff");
  }
  // Sơn mặt đường
  for (const d of L.decals) {
    const [A,B,C,D] = d.pts, len = Math.hypot(B[0]-A[0], B[1]-A[1]), k = Math.max(1, Math.ceil(len/1));
    const mix = (p, q, t) => [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t], lift = d.c === "#b08d5c" || d.c === "#c4a878" ? 0.002 : d.c === "#8d929b" ? 0.003 : 0.006;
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
  for (const [a,b] of L.lines) band(a, b, 0.1, 0.008, 0.009, "#ffffff");     // QCVN 15: vạch giới hạn trắng, rộng 0,1 m
  for (const [a,b] of L.kerbs) band(a, b, 0.2, 0, 0.15, "#d9d6cc");
  // Thân dốc: hai tường bên
  if (L.hill) for (const sd of [-1,1]) for (let u = 0; u < 2*L.hill.up + L.hill.top; u++) {
    const a = toWorld(L.hill, u, sd*(L.half+0.4)), b = toWorld(L.hill, u+1, sd*(L.half+0.4));
    m.quad([a[0],0,a[1]], [b[0],0,b[1]], [b[0],heightAt(L, ...toWorld(L.hill, u+1, 0)),b[1]], [a[0],heightAt(L, ...toWorld(L.hill, u, 0)),a[1]], "#b9b5aa");
  }
}

export { buildRoads };
