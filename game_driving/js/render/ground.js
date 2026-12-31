import { outDist } from "../core/geometry.js";

/* Kiểu vẽ mặt đường dùng chung cho bản đồ 2D và cảnh 3D: bó vỉa đỏ trắng, vạch mép vàng, nhựa loang màu, cỏ.
   QCVN 15:2026 mục 2.1.9 quy định vạch giới hạn màu TRẮNG; để vàng theo ảnh chủ repo đưa. Muốn đúng quy chuẩn thì đổi EDGE. */
const EDGE = "#e8b321", RED = "#cf2a30", WHITE = "#f3f2ed";
const KERB = { inner:0.1, outer:0.2, red:0.95, white:1.35 };       // mép trong, mép ngoài so với tim vỉa (mép trong phải cách đường 0,2 m), độ dài từng khoang sơn
const TILE_M = { asphalt:10, grass:5 };                            // một ô vân phủ bao nhiêu mét

// Nối các đoạn rời thành đường liền; closed: vòng kín
function chains(segs) {
  const same = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1]) < 1e-6, out = [];
  for (const [a, b] of segs) { const c = out[out.length-1]; if (same(a, b)) continue; if (c && !c.closed && same(c.pts[c.pts.length-1], a)) { if (same(b, c.pts[0])) c.closed = true; else c.pts.push(b); } else out.push({ pts:[a, b], closed:false }); }
  // Đường viền ghép từ nhiều hình: nối đầu này với đuôi kia, sai lệch vài cm ở góc thì lấy điểm giữa
  const near = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1]) < 0.05, end = c => c.pts[c.pts.length-1];
  for (let i = 0; i < out.length; i++) for (let j; !out[i].closed;) {
    const c = out[i], e = end(c);
    if (c.pts.length > 2 && near(e, c.pts[0])) { c.closed = true; c.pts.pop(); break; }
    j = out.findIndex((o, k) => k !== i && !o.closed && near(e, o.pts[0])); if (j < 0) break;
    const o = out[j].pts; c.pts.splice(-1, 1, [(e[0]+o[0][0])/2, (e[1]+o[0][1])/2], ...o.slice(1)); out.splice(j, 1); if (j < i) i--;
  }
  return out;
}
// Pháp tuyến tại từng đỉnh, kéo dài ở góc để dải không bị hở
function normals({ pts, closed }) {
  const n = pts.length, dir = i => { const a = pts[(i+n)%n], b = pts[(i+1+n)%n], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [-(b[1]-a[1])/l, (b[0]-a[0])/l]; };
  return pts.map((_, i) => { const p = i || closed ? dir(i-1) : dir(i), q = i < n-1 || closed ? dir(i) : dir(i-1), x = p[0]+q[0], y = p[1]+q[1], l2 = x*x+y*y; if (l2 < 0.4) return q; return [2*x/l2, 2*y/l2]; });
}
// Khoang sơn của bó vỉa: mỗi khoang là dãy cặp điểm [mép trong, mép ngoài] kèm màu
function kerbBlocks(L) {
  const out = [], dist = (a, b) => Math.hypot(b[0]-a[0], b[1]-a[1]);
  for (const c of chains(L.kerbs)) {
    // Phía ngoài đường nằm bên nào của chuỗi điểm: thử ở giữa đoạn dài nhất
    const Q = c.closed ? [...c.pts, c.pts[0]] : c.pts; let far = 1; for (let i = 2; i < Q.length; i++) if (dist(Q[i-1], Q[i]) > dist(Q[far-1], Q[far])) far = i;
    const [a, b] = [Q[far-1], Q[far]], l = dist(a, b), off = k => outDist(L.region, (a[0]+b[0])/2 - (b[1]-a[1])/l*k, (a[1]+b[1])/2 + (b[0]-a[0])/l*k), s = off(0.1) > off(-0.1) ? 1 : -1;
    if (!L.shape) c.pts = roundOut(c, s);
    const N = normals(c), P = c.closed ? [...c.pts, c.pts[0]] : c.pts, M = c.closed ? [...N, N[0]] : N, at = [0];
    for (let i = 1; i < P.length; i++) at.push(at[i-1] + dist(P[i-1], P[i]));
    const total = at[at.length-1], pair = KERB.red + KERB.white, k = total/pair < 1 ? 1 : total/pair/Math.round(total/pair), sharp = at.filter((_, i) => Math.hypot(...M[i]) > 1.15);
    // Tại đỉnh thì cắt theo đường phân giác, giữa đoạn thẳng thì cắt vuông góc
    const pt = d => { let i = 1; while (i < at.length-1 && at[i] < d - 1e-6) i++; const len = at[i]-at[i-1] || 1, t = (d-at[i-1])/len, m = [0,1].map(j => P[i-1][j] + (P[i][j]-P[i-1][j])*t);
      const n = t < 1e-4 ? M[i-1] : t > 1-1e-4 ? M[i] : [-(P[i][1]-P[i-1][1])/len, (P[i][0]-P[i-1][0])/len];
      return [[m[0]-n[0]*s*KERB.inner, m[1]-n[1]*s*KERB.inner], [m[0]+n[0]*s*KERB.outer, m[1]+n[1]*s*KERB.outer]]; };
    for (let d = 0, r = 0; d < total - 1e-4; r ^= 1) {
      let e = Math.min(total, d + (r ? KERB.white : KERB.red)*k); if (total - e < 0.3) e = total;
      e = sharp.find(x => x > d + 0.3 && Math.abs(x-e) < 0.3) ?? e;                 // ranh giới màu sát góc nhọn thì dời đúng vào góc
      out.push({ c:r ? WHITE : RED, q:[d, ...at.filter(x => x > d+1e-4 && x < e-1e-4), e].map(pt) }); d = e;
    }
  }
  return out;
}
// Góc lồi ra ngoài: bo tròn quanh góc đường, vỉa vẫn cách mép đường đúng bằng chỗ thẳng. Góc lõm giữ nguyên
function roundOut({ pts, closed }, s) {
  const n = pts.length, R = 0.3;
  return pts.flatMap((v, i) => {
    if (!closed && (i === 0 || i === n-1)) return [v];
    const unit = (a, b) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [(b[0]-a[0])/l, (b[1]-a[1])/l]; }, p = unit(pts[(i+n-1)%n], v), q = unit(v, pts[(i+1)%n]), turn = p[0]*q[1] - p[1]*q[0];
    if (turn*s > -0.6) return [v];
    const np = [-p[1]*s, p[0]*s], nq = [-q[1]*s, q[0]*s], o = [v[0] - (np[0]+nq[0])*R, v[1] - (np[1]+nq[1])*R];       // góc của phần đường
    return Array.from({ length:7 }, (_, k) => { const a = k/6*Math.PI/2, x = Math.cos(a), y = Math.sin(a); return [o[0] + R*(np[0]*x+nq[0]*y), o[1] + R*(np[1]*x+nq[1]*y)]; });
  });
}
// Ô chữ nhật của bài lẻ nới thêm 0,25 m để nhựa phủ kín tới dưới chân bó vỉa
const underKerb = q => { const X = q.map(p => p[0]), Y = q.map(p => p[1]), e = 0.25, x0 = Math.min(...X)-e, x1 = Math.max(...X)+e, y0 = Math.min(...Y)-e, y1 = Math.max(...Y)+e; return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]; };
// Vạch mép: dải liền rộng w
function edgeStrips(L, w = 0.1) {
  return chains(L.edges).map(c => { const N = normals(c), r = c.pts.map((p, i) => [[p[0]-N[i][0]*w/2, p[1]-N[i][1]*w/2], [p[0]+N[i][0]*w/2, p[1]+N[i][1]*w/2]]); return c.closed ? [...r, r[0]] : r; });
}

/* ----- Vân mặt đất: vẽ lặp qua mép để ghép ô không lộ đường nối; số ngẫu nhiên cố định nên lần nào cũng giống nhau ----- */
const random = seed => () => (seed = (seed*48271) % 2147483647)/2147483647;
const wrap = (w, h, x, y, r, f) => { for (const dx of [-w,0,w]) for (const dy of [-h,0,h]) if (x+dx > -r && x+dx < w+r && y+dy > -r && y+dy < h+r) f(x+dx, y+dy); };
function paintAsphalt(c, w, h) {
  const R = random(7), u = w/1024; c.fillStyle = "#7b7e84"; c.fillRect(0,0,w,h);
  for (let i = 0; i < 70; i++) { const r = (50 + R()*150)*u, x = R()*w, y = R()*h, dark = R() < 0.55, a = 0.05 + R()*0.09;
    wrap(w, h, x, y, r, (X, Y) => { const g = c.createRadialGradient(X,Y,0,X,Y,r); g.addColorStop(0, dark ? `rgba(45,48,56,${a})` : `rgba(205,206,210,${a})`); g.addColorStop(1, "rgba(120,120,125,0)"); c.fillStyle = g; c.fillRect(X-r,Y-r,2*r,2*r); }); }
  for (let i = 0; i < 26000; i++) { const v = R()*0.26 - 0.14, s = (0.8 + R()*2)*u; c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; c.fillRect(R()*w, R()*h, s, s); }
  c.lineCap = "round";                                               // vết nứt mảnh
  for (let i = 0; i < 4; i++) { let x = R()*w, y = R()*h, a = R()*6.28; const p = [[x,y]]; for (let k = 0; k < 16; k++) { a += (R()-0.5)*0.9; x += Math.cos(a)*16*u; y += Math.sin(a)*16*u; p.push([x,y]); }
    for (const dx of [-w,0,w]) for (const dy of [-h,0,h]) { c.strokeStyle = "rgba(35,37,42,.42)"; c.lineWidth = 1.7*u; c.beginPath(); p.forEach(([X,Y],j) => j ? c.lineTo(X+dx,Y+dy) : c.moveTo(X+dx,Y+dy)); c.stroke(); } }
}
function paintGrass(c, w, h) {
  const R = random(11), u = w/512; c.fillStyle = "#4f8a2b"; c.fillRect(0,0,w,h);
  for (let i = 0; i < 40; i++) { const r = (30 + R()*60)*u, x = R()*w, y = R()*h, d = R() < 0.5; wrap(w, h, x, y, r, (X, Y) => { const g = c.createRadialGradient(X,Y,0,X,Y,r); g.addColorStop(0, d ? "rgba(30,70,15,.22)" : "rgba(150,200,70,.16)"); g.addColorStop(1, "rgba(80,140,45,0)"); c.fillStyle = g; c.fillRect(X-r,Y-r,2*r,2*r); }); }
  for (let i = 0; i < 15000; i++) { const x = R()*w, y = R()*h, a = R()*6.28, l = (3 + R()*6)*u; c.strokeStyle = `hsla(${84+R()*26},${48+R()*22}%,${17+R()*36}%,.75)`; c.lineWidth = (0.7 + R()*0.9)*u;
    wrap(w, h, x, y, l, (X, Y) => { c.beginPath(); c.moveTo(X,Y); c.lineTo(X+Math.cos(a)*l, Y+Math.sin(a)*l); c.stroke(); }); }
}

export { EDGE, KERB, TILE_M, kerbBlocks, edgeStrips, underKerb, paintAsphalt, paintGrass };
