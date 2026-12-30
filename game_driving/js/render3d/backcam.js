import { D2R, advance, steerAngle, toWorld } from "../core/vehicle.js";
import { V3 } from "./mesh.js";

/* --- Camera lùi ---
   Gắn trên biển số, chúc xuống để thấy sát cản sau. Ống kính góc rộng kiểu mắt cá: khoảng cách trên ảnh tỉ lệ với góc nhìn,
   nên mép ảnh bị cong như camera thật. Ảnh lật trái phải để bên phải màn hình là bên phải xe.
   Toạ độ trên ảnh: X từ -1 (trái) đến 1 (phải), Y từ -1 (đáy) đến 1 (đỉnh). Cách tính: doc/tinh-toan.md mục 11. */
const CAM = { h:0.86, back:0.06, tilt:30*D2R, half:62*D2R, asp:460/300 };      // cao, thò sau cản, góc chúc, nửa góc nhìn ngang, tỉ lệ ảnh
const MARKS = [0.5, 1, 2, 3];                                                  // vạch khoảng cách tính từ cản sau (m)
const camEye = car => [-car.ro - CAM.back, CAM.h, 0];
const DIR = [-Math.cos(CAM.tilt), -Math.sin(CAM.tilt), 0], UP = [-Math.sin(CAM.tilt), Math.cos(CAM.tilt), 0];
// Hướng nhìn ứng với một điểm trên ảnh, dạng (ngang, dọc) chia cho chiều sâu
function ray(X, Y) {
  const a = X*CAM.half, b = Y*CAM.half/CAM.asp, r = Math.hypot(a, b), k = r < 1e-6 ? 1 : Math.tan(r)/r;
  return [a*k, b*k];
}
const [TX, TY] = ray(1, 1);                   // khung nhìn phẳng đủ rộng để chứa cả góc ảnh
// Điểm trong hệ xe [x, cao, z] hiện ở đâu trên ảnh; null nếu nằm sau ống kính
function onCam(car, p) {
  const q = V3.sub(p, camEye(car)), z = V3.dot(q, DIR), y = V3.dot(q, UP), x = q[2], d = Math.hypot(x, y), r = Math.atan2(d, z);
  if (r > 85*D2R) return null;
  const k = d < 1e-9 ? 0 : r/d/CAM.half;
  return [x*k, y*k*CAM.asp];
}
const inCam = q => !!q && Math.abs(q[0]) <= 1 && Math.abs(q[1]) <= 1;
// Lưới bẻ cong ảnh phẳng thành ảnh mắt cá, đặt vào khung [x0, x1] của màn hình. Texture dựng ngược (hàng đầu là đỉnh ảnh) như ảnh canvas
function warpInto(m, x0, x1, n = 28) {
  const P = (i, j) => { const X = i/n*2-1, Y = j/n*2-1, [a, b] = ray(X, Y); return { p:[x0 + (X+1)/2*(x1-x0), -Y, 0], t:[(1 - a/TX)/2, (1 + b/TY)/2] }; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [P(i,j), P(i+1,j), P(i+1,j+1), P(i,j+1)]; m.quad(...q.map(v => v.p), "#ffffff", q.map(v => v.t)); }
}
/* Vạch dẫn: hai đường mờ thẳng là bề ngang xe nếu lùi thẳng; đường màu là chỗ hai góc cản sau sẽ đi qua với góc lái hiện tại.
   Đỏ tới 0,5 m, vàng tới 1 m, xanh tới 3 m. */
function guides(car, sw) {
  const w = car.W/2, d = steerAngle(car, sw), color = s => s <= 0.5 ? "#ff3b30" : s <= 1 ? "#ffd21f" : "#35e06a", out = [];
  const spot = (s, v, turn) => { const [x, y] = toWorld(advance(car, { x:0, y:0, h:0 }, turn, -s), -car.ro, v); return onCam(car, [x, 0, y]); };
  const run = (turn, v, col, wd) => { for (let s = 0.2; s < 2.999; s += 0.1) out.push({ a:spot(s, v, turn), b:spot(s+0.1, v, turn), col:col || color(s+0.05), wd }); };
  for (const v of [-w, w]) { run(0, v, "#9fb3c8", 0.004); run(d, v, null, 0.011); }
  for (const s of MARKS) for (let i = 0; i < 10; i++) out.push({ a:spot(s, -w + i*w/5, d), b:spot(s, -w + (i+1)*w/5, d), col:color(s), wd:0.009 });
  return out.filter(l => l.a && l.b);
}

export { CAM, DIR, UP, TX, TY, MARKS, camEye, onCam, inCam, warpInto, guides };
