// Đảo cỏ trong sân: mọi chỗ cách mép làn hơn `margin` mét (marching squares).
import { outDist, segDist } from "./geometry.js";

export function buildIslands(region, w, h, margin, paved = [], step = 0.5, inset = 0.8, round = 0.4) {
  const nx = Math.round(w/step), ny = Math.round(h/step), f = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = i*step, y = j*step;
    // paved: các khu trải nhựa ngoài làn (bãi xe), không phải đảo cỏ
    f.push(Math.min(outDist(region, x, y) - margin, Math.min(x, y, w-x, h-y) - inset,
      ...paved.map(b => Math.max(b.x0-x, x-b.x1, b.y0-y, y-b.y1))));
  }
  // Bo tròn đầu nhọn: đảo = các điểm cách "lõi" (phần đảo lùi vào `round` mét) không quá `round`
  const core = trace(f.map(v => v - round), nx, ny, step).edges, W = nx+1;
  const near = new Map();                               // chỉ số ô lưới -> khoảng cách tới mép lõi
  for (const [a, b] of core) {
    const x0 = Math.floor((Math.min(a[0],b[0]) - round)/step), x1 = Math.ceil((Math.max(a[0],b[0]) + round)/step);
    const y0 = Math.floor((Math.min(a[1],b[1]) - round)/step), y1 = Math.ceil((Math.max(a[1],b[1]) + round)/step);
    for (let j = Math.max(0,y0); j <= Math.min(ny,y1); j++) for (let i = Math.max(0,x0); i <= Math.min(nx,x1); i++) {
      const k = j*W + i, d = segDist(i*step, j*step, a, b);
      if (!(near.get(k) <= d)) near.set(k, d);
    }
  }
  for (let k = 0; k < f.length; k++) if (f[k] > 0 && f[k] <= round) f[k] = Math.min(f[k], round - (near.has(k) ? near.get(k) : 2*round));
  return trace(f, nx, ny, step);
}

// Marching squares: vùng f > 0 thành các đa giác lồi (để tô) và các đoạn mép (để dựng bó vỉa)
function trace(f, nx, ny, step) {
  const polys = [], edges = [];
  for (let j = 0; j < ny; j++) {
    let run = -1;                                       // gộp các ô đầy liền nhau thành một dải
    const flush = i => { if (run >= 0) polys.push([[run*step,j*step],[i*step,j*step],[i*step,(j+1)*step],[run*step,(j+1)*step]]); run = -1; };
    for (let i = 0; i < nx; i++) {
      const c = [[i,j],[i+1,j],[i+1,j+1],[i,j+1]], v = c.map(([a,b]) => f[b*(nx+1) + a]);
      if (v.every(t => t > 0)) { if (run < 0) run = i; continue; }
      flush(i);
      if (v.every(t => t <= 0)) continue;
      const poly = [], cut = [];
      for (let k = 0; k < 4; k++) {
        const n = (k+1) % 4;
        if (v[k] > 0) poly.push([c[k][0]*step, c[k][1]*step]);
        if ((v[k] > 0) !== (v[n] > 0)) {
          const t = v[k]/(v[k]-v[n]), p = [(c[k][0] + (c[n][0]-c[k][0])*t)*step, (c[k][1] + (c[n][1]-c[k][1])*t)*step];
          poly.push(p); cut.push({ p, out:v[k] > 0 });
        }
      }
      polys.push(poly);
      // nối mỗi điểm đi ra với điểm đi vào kế tiếp
      cut.forEach((q, k) => { if (q.out) edges.push([q.p, cut[(k+1) % cut.length].p]); });
    }
    flush(nx);
  }
  return { polys, edges };
}
