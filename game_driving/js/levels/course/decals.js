import { boxLocal } from "../../core/vehicle.js";

// Nền các khu bài thi: sáng là hạng B, nâu là hạng C1, C, trắng là gạch chéo cấm vào
const ZONES = { B:"#9aa0aa", C:"#8f8069", H:"#ffffff" };
const ZONES_2D = { B:"#747a84", C:"#6b6259", H:"#f4f4f0" };

// Trên bản đồ 2D: phủ mờ lên nền nhựa để vẫn thấy vân
const ZONES_TINT = { B:"#c3d2ea30", C:"#8a5a2055", H:"#f4f4f0" };

// Mặt cầu dốc: bê tông, phần đỉnh sáng hơn
const HILL = { ramp:"#a8a498", top:"#bab6aa" };

// Sơn trên mặt đường của bài liên tục (dùng chung cho 2D và 3D)
function courseDecals(L) {
  const out = [], add = (pts, c) => out.push({ pts, c }), W = "#f4f4f0";
  // Hình chữ nhật trong hệ (u dọc, v ngang) của một điểm có hướng
  const patch = (q, u0, u1, v0, v1, c) => add(boxLocal(q, u0, u1, v0, v1), c);
  const across = (q, len, th, c) => patch(q, -th/2, th/2, -len/2, len/2, c);
  // Đường hai làn: làn thứ hai luôn nằm bên trái làn chạy
  const line = q => patch(q, -0.1, 0.1, q.wide ? -3*L.half : -L.half, L.half, W);
  line(L.startLine); line(L.finishLine);
  for (const k in L.stops) line(L.stops[k]);
  // Vạch đi bộ
  for (const z of L.zebras) for (let i = 0; i < z.n; i++) { const v = (i - (z.n-1)/2)*0.78; patch(z, -1.2, 1.2, v - 0.2, v + 0.2, W); }
  const h = L.hill, half = h.half + 0.25;   // phủ tới bó vỉa
  patch(h, 0, h.up, -half, half, HILL.ramp); patch(h, h.up, h.up+h.top, -half, half, HILL.top); patch(h, h.up+h.top, 2*h.up+h.top, -half, half, HILL.ramp);
  line(L.stops.hill);
  // Mũi tên đi thẳng ở hai làn, chân dốc và qua đỉnh dốc
  for (const u of [3, 2*h.up + h.top - 8]) for (const v of [-L.half, L.half]) {
    patch(h, u, u+1.6, v-0.08, v+0.08, W);
    const p = (du, dv) => boxLocal(h, u+1.6+du, u+1.6+du, v+dv, v+dv)[0];
    add([p(0,-0.28), p(1.1,0), p(1.1,0), p(0,0.28)], W);
  }
  const t = L.track;
  for (const s of [-1,1]) patch(t, 0, t.len, s*t.w/2 + (s<0 ? -0.1 : 0), s*t.w/2 + (s<0 ? 0 : 0.1), W);
  const tc = L.trackC;
  for (const s of [-1,1]) patch(tc, 0, tc.len, s*tc.w/2 - 0.05, s*tc.w/2 + 0.05, W);
  for (const u of [-0.7, 0.7]) patch(L.rails, u-0.05, u+0.05, -4.6, 4.6, W);
  for (let i = -5; i <= 5; i++) patch(L.rails, -1.2, 1.2, i*0.8-0.1, i*0.8+0.1, W);
  for (const g of L.gearMarks) across(g, L.D.Bv, 0.3, "#2f7fd0");
  return out;
}

export { HILL, ZONES, ZONES_2D, ZONES_TINT, courseDecals };
