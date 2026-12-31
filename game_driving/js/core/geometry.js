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
/* ----- Vùng được phép chạy: hợp các đa giác `polys`, hoặc một hình có lỗ `rings` ----- */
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
const ringEdges = rings => rings.flatMap(r => r.map((a, i) => [a, r[(i+1) % r.length]]));
// Vùng là hình có lỗ (quy tắc chẵn-lẻ). Cạnh được chia theo dải y rộng 1 m để thử điểm trong/ngoài cho nhanh.
function ringRegion(rings) {
  const edges = ringEdges(rings), bands = new Map();
  for (const e of edges) for (let k = Math.floor(Math.min(e[0][1], e[1][1])); k <= Math.max(e[0][1], e[1][1]); k++) {
    if (!bands.has(k)) bands.set(k, []);
    bands.get(k).push(e);
  }
  return { polys:[], edges, bands };
}
// Cắt hình có lỗ thành các hình thang (đa giác lồi) để dựng lưới 3D
function trapezoids(rings) {
  const edges = ringEdges(rings).filter(([a, b]) => a[1] !== b[1]), ys = [...new Set(rings.flat().map(p => p[1]))].sort((a, b) => a-b), out = [];
  for (let i = 1; i < ys.length; i++) {
    const y0 = ys[i-1], y1 = ys[i], X = ([a, b], y) => a[0] + (b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
    const cut = edges.filter(([a, b]) => Math.min(a[1], b[1]) <= y0 && Math.max(a[1], b[1]) >= y1).map(e => [X(e, y0), X(e, y1)]).sort((p, q) => p[0]+p[1]-q[0]-q[1]);
    for (let k = 0; k+1 < cut.length; k += 2) out.push([[cut[k][0],y0], [cut[k+1][0],y0], [cut[k+1][1],y1], [cut[k][1],y1]]);
  }
  return out;
}
// Khoảng cách từ điểm ra ngoài vùng (0 = đang ở trong). >0: đè vạch; >0.2: leo vỉa.
function outDist(region, x, y) {
  let best = Infinity;
  if (region.edges) {
    let c = false;
    for (const [a, b] of region.bands.get(Math.floor(y)) || []) if ((a[1] > y) !== (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1]) + a[0]) c = !c;
    if (c) return 0;
    for (const [a, b] of region.edges) best = Math.min(best, segDist(x, y, a, b));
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
    const len = Math.hypot(b[0]-a[0], b[1]-a[1]), k = Math.max(1, Math.ceil(len/0.02)); let open = null;      // dò từng 2 cm để hai cạnh gặp nhau đúng góc, rồi gộp lại thành đoạn dài
    for (let i = 0; i < k; i++) {
      const P = t => [a[0]+(b[0]-a[0])*t + n[0]*off, a[1]+(b[1]-a[1])*t + n[1]*off];
      const p = P(i/k), q = P((i+1)/k);
      if (outDist(region, (p[0]+q[0])/2, (p[1]+q[1])/2) >= d - 0.005) { if (open) open[1] = q; else out.push(open = [p,q]); } else open = null;
    }
  };
  for (const p of region.polys) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i+1)%p.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]), u = [(b[0]-a[0])/l, (b[1]-a[1])/l];
    let n = [-u[1], u[0]];
    if (inPoly((a[0]+b[0])/2 + n[0]*0.02, (a[1]+b[1])/2 + n[1]*0.02, p)) n = [u[1], -u[0]];
    emit([a[0]-u[0]*d, a[1]-u[1]*d], [b[0]+u[0]*d, b[1]+u[1]*d], n, d);
  }
  return out;
}
const box2 = (x0, y0, x1, y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];

export { overlap, ringEdges, ringRegion, trapezoids, segDist, inPoly, outDist, outline, box2 };
