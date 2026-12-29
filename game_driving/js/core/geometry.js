import { D2R } from "./vehicle.js";

// Giao nhau đa giác lồi (SAT) — dùng được cả cho đoạn thẳng
function overlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const q = P[i], r = P[(i+1) % P.length], nx = q[1]-r[1], ny = r[0]-q[0];
    let a0=Infinity, a1=-Infinity, b0=Infinity, b1=-Infinity;
    for (const [x,y] of A) { const t = x*nx+y*ny; a0 = Math.min(a0,t); a1 = Math.max(a1,t); }
    for (const [x,y] of B) { const t = x*nx+y*ny; b0 = Math.min(b0,t); b1 = Math.max(b1,t); }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
/* ----- Vùng được phép chạy = hợp các dải đường (đường tim + nửa rộng) và đa giác ----- */
function newPath(x, y) {
  return {
    pts:[[x,y]],
    L(x, y) { this.pts.push([x,y]); return this; },
    arc(cx, cy, t0, t1) {                 // góc theo độ, hệ trục màn hình
      const last = this.pts[this.pts.length-1], r = Math.hypot(last[0]-cx, last[1]-cy);
      const n = Math.max(4, Math.ceil(Math.abs(t1-t0)*D2R*r/0.45));
      for (let i = 1; i <= n; i++) { const t = (t0 + (t1-t0)*i/n)*D2R; this.pts.push([cx + r*Math.cos(t), cy + r*Math.sin(t)]); }
      return this;
    },
    corners(r, ...v) {                    // đi qua các đỉnh vuông góc, bo bán kính r
      v = [this.pts[this.pts.length-1], ...v];
      for (let i = 1; i < v.length-1; i++) {
        const p = v[i-1], q = v[i], n = v[i+1], l1 = Math.hypot(q[0]-p[0], q[1]-p[1]), l2 = Math.hypot(n[0]-q[0], n[1]-q[1]);
        const u = [(q[0]-p[0])/l1, (q[1]-p[1])/l1], w = [(n[0]-q[0])/l2, (n[1]-q[1])/l2];
        const st = [q[0]-u[0]*r, q[1]-u[1]*r], en = [q[0]+w[0]*r, q[1]+w[1]*r], c = [st[0]+w[0]*r, st[1]+w[1]*r];
        const t0 = Math.atan2(st[1]-c[1], st[0]-c[0])/D2R, t1 = Math.atan2(en[1]-c[1], en[0]-c[0])/D2R;
        this.L(...st).arc(c[0], c[1], t0, t0 + ((t1-t0+540) % 360 - 180));
      }
      return this.L(...v[v.length-1]);
    },
  };
}
function segDist(x, y, a, b) {
  const dx = b[0]-a[0], dy = b[1]-a[1], l = dx*dx+dy*dy;
  const t = l ? Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy)/l)) : 0;
  return Math.hypot(x-a[0]-t*dx, y-a[1]-t*dy);
}
function inPoly(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length-1; i < pts.length; j = i++) {
    const [xi,yi] = pts[i], [xj,yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj-xi)*(y-yi)/(yj-yi) + xi) c = !c;
  }
  return c;
}
// Khoảng cách từ điểm ra ngoài vùng (0 = đang ở trong). >0: đè vạch; >0.2: leo vỉa.
function outDist(region, x, y) {
  let best = Infinity;
  for (const s of region.strips) for (let i = 1; i < s.pts.length; i++) {
    const d = segDist(x, y, s.pts[i-1], s.pts[i]) - s.half;
    if (d <= 0) return 0;
    if (d < best) best = d;
  }
  for (const p of region.polys) {
    if (inPoly(x, y, p)) return 0;
    for (let i = 0; i < p.length; i++) best = Math.min(best, segDist(x, y, p[i], p[(i+1)%p.length]));
  }
  return best;
}
// Đường bao của vùng, lùi ra ngoài d mét (dùng để vẽ vạch giới hạn và bó vỉa)
function outline(region, d) {
  const out = [];
  const emit = (a, b, n, off) => {        // đoạn a-b dịch theo pháp tuyến n
    const len = Math.hypot(b[0]-a[0], b[1]-a[1]), k = Math.max(1, Math.ceil(len/0.3));
    for (let i = 0; i < k; i++) {
      const P = t => [a[0]+(b[0]-a[0])*t + n[0]*off, a[1]+(b[1]-a[1])*t + n[1]*off];
      const p = P(i/k), q = P((i+1)/k);
      if (outDist(region, (p[0]+q[0])/2, (p[1]+q[1])/2) >= d - 0.02) out.push([p,q]);
    }
  };
  for (const s of region.strips) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i-1], b = s.pts[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]);
      if (l < 1e-6) continue;
      const n = [-(b[1]-a[1])/l, (b[0]-a[0])/l];
      emit(a, b, n, s.half+d); emit(a, b, n, -(s.half+d));
      // nối liền hai đoạn kế nhau: mặt ngoài khúc cua nếu không sẽ hở
      const p = s.pts[i-2], m = p ? Math.hypot(a[0]-p[0], a[1]-p[1]) : 0;
      if (m > 1e-6) for (const off of [s.half+d, -(s.half+d)]) {
        const q = [a[0] - (a[1]-p[1])/m*off, a[1] + (a[0]-p[0])/m*off], r = [a[0] + n[0]*off, a[1] + n[1]*off];
        const gap = Math.hypot(r[0]-q[0], r[1]-q[1]);
        if (gap > 0.02 && gap < 1) emit(q, r, [0,0], 0);
      }
    }
    for (const [e, f] of [[0,1],[s.pts.length-1, s.pts.length-2]]) {   // bịt đầu cụt
      const a = s.pts[e], b = s.pts[f], t = Math.atan2(a[1]-b[1], a[0]-b[0]);
      let prev = null;
      for (let i = 0; i <= 8; i++) {
        const g = t - Math.PI/2 + Math.PI*i/8, q = [a[0]+(s.half+d)*Math.cos(g), a[1]+(s.half+d)*Math.sin(g)];
        if (prev) emit(prev, q, [0,0], 0);
        prev = q;
      }
    }
  }
  for (const p of region.polys) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i+1)%p.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]), u = [(b[0]-a[0])/l, (b[1]-a[1])/l];
    let n = [-u[1], u[0]];
    if (inPoly((a[0]+b[0])/2 + n[0]*0.02, (a[1]+b[1])/2 + n[1]*0.02, p)) n = [u[1], -u[0]];
    emit([a[0]-u[0]*d, a[1]-u[1]*d], [b[0]+u[0]*d, b[1]+u[1]*d], n, d);
  }
  return out;
}
const box2 = (x0, y0, x1, y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];

export { overlap, newPath, segDist, inPoly, outDist, outline, box2 };
