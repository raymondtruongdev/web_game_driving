import { boxLocal } from "../../core/vehicle.js";

// Sơn trên mặt đường của bài liên tục (dùng chung cho 2D và 3D)
function courseDecals(L) {
  const ZONE = "#8d929b", out = [], add = (pts, c) => out.push({ pts, c }), W = "#f4f4f0";
  // Hình chữ nhật trong hệ (u dọc, v ngang) của một điểm có hướng
  const patch = (q, u0, u1, v0, v1, c) => add(boxLocal(q, u0, u1, v0, v1), c);
  const across = (q, len, th, c) => patch(q, -th/2, th/2, -len/2, len/2, c);
  // Nền sáng ở các khu bài thi và chỗ đỗ
  const inside = ([x,y]) => L.zones.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);
  for (let i = 1; i < L.route.length; i++) {
    const a = L.route[i-1].p, b = L.route[i].p, len = Math.hypot(b[0]-a[0], b[1]-a[1]);
    if (len > 0 && len < 0.6 && inside(a) && inside(b)) patch({ x:a[0], y:a[1], h:Math.atan2(b[1]-a[1], b[0]-a[0]) }, -0.05, len+0.3, -L.half, L.half, ZONE);
  }
  for (const b of L.bays) add(b.poly, ZONE);
  for (const q of L.cPolys) if (q.every(inside)) add(q, ZONE);
  across(L.startLine, L.D.Bv, 0.2, W); across(L.finishLine, L.D.Bv, 0.2, W);
  for (const k in L.stops) across(L.stops[k], L.D.Bv, 0.2, W);
  // Vạch đi bộ
  for (const z of L.zebras) for (let i = -2; i <= 2; i++) patch(z, -1, 1, i*0.75 - 0.2, i*0.75 + 0.2, W);
  const h = L.hill, half = L.D.Bv/2;
  patch(h, 0, h.up, -half, half, "#b08d5c"); patch(h, h.up, h.up+h.top, -half, half, "#c4a878"); patch(h, h.up+h.top, 2*h.up+h.top, -half, half, "#b08d5c");
  across(L.stops.hill, L.D.Bv, 0.2, W);
  const t = L.track;
  for (const s of [-1,1]) patch(t, 0, t.len, s*t.w/2 + (s<0 ? -0.1 : 0), s*t.w/2 + (s<0 ? 0 : 0.1), W);
  const tc = L.trackC;
  for (const s of [-1,1]) patch(tc, 0, tc.len, s*tc.w/2 - 0.05, s*tc.w/2 + 0.05, W);
  for (const u of [-0.7, 0.7]) patch(L.rails, u-0.05, u+0.05, -3.2, 3.2, W);
  for (let i = -3; i <= 3; i++) patch(L.rails, -1.2, 1.2, i*0.8-0.1, i*0.8+0.1, W);
  for (const g of L.gearMarks) across(g, L.D.Bv, 0.3, "#2f7fd0");
  return out;
}

export { courseDecals };
