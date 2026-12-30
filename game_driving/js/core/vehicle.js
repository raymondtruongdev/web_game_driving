
/* ===== Mô hình xe & sa hình (đơn vị: mét, radian; trục y hướng xuống) ===== */
const D2R = Math.PI / 180;

// Thông số gần đúng theo phân khúc (m). turn = bán kính quay vòng tối thiểu ở bánh trước phía ngoài.
// Hiện chỉ có sedan; muốn thêm xe thì thêm một mục vào đây.
const CARS = {
  sedan: { name:"Sedan hạng B (kiểu Vios)", L:4.43, W:1.73, wb:2.55, tr:1.48, fo:0.89, turn:5.1, lock:540, tyre:0.185 },
};
for (const c of Object.values(CARS)) {
  c.ro = c.L - c.wb - c.fo;                                   // nhô đuôi
  c.Rmin = Math.sqrt(c.turn*c.turn - c.wb*c.wb) - c.tr/2;     // bán kính tâm cầu sau
  c.dmax = Math.atan(c.wb / c.Rmin);                          // góc lái tương đương (mô hình xe đạp)
}

// Góc bánh trước quy đổi từ góc vô lăng (độ). Dương = đánh phải.
const steerAngle = (car, sw) => sw / car.lock * car.dmax;

// Góc Ackermann của từng bánh trước [trái, phải]
function ackermann(car, d) {
  if (Math.abs(d) < 1e-6) return [0, 0];
  const R = car.wb / Math.tan(d);       // có dấu
  return [Math.atan(car.wb / (R + car.tr/2)), Math.atan(car.wb / (R - car.tr/2))];
}

// Tích phân chính xác theo cung tròn; (x,y) là tâm cầu sau, s = quãng đường có dấu
function advance(car, p, d, s) {
  const k = Math.tan(d) / car.wb;
  if (Math.abs(k) < 1e-7) return { x:p.x + s*Math.cos(p.h), y:p.y + s*Math.sin(p.h), h:p.h };
  const h = p.h + s*k;
  return { x:p.x + (Math.sin(h) - Math.sin(p.h))/k, y:p.y - (Math.cos(h) - Math.cos(p.h))/k, h };
}

// Điểm trong hệ xe (u: dọc về đầu xe, v: ngang về bên phải) -> thế giới
function toWorld(p, u, v) {
  const c = Math.cos(p.h), s = Math.sin(p.h);
  return [p.x + u*c - v*s, p.y + u*s + v*c];
}
// Ngược lại: điểm thế giới -> (u, v) trong hệ của p
function toLocal(p, x, y) {
  const c = Math.cos(p.h), s = Math.sin(p.h), dx = x - p.x, dy = y - p.y;
  return [dx*c + dy*s, -dx*s + dy*c];
}
const boxLocal = (p, u0, u1, v0, v1) => [toWorld(p,u0,v0), toWorld(p,u1,v0), toWorld(p,u1,v1), toWorld(p,u0,v1)];

function bodyPoly(car, p) {
  const f = car.wb + car.fo, r = -car.ro, w = car.W/2, a = 0.35, b = 0.18;
  return [[r,-w+b],[r+b,-w],[f-a,-w],[f,-w+a],[f,w-a],[f-a,w],[r+b,w],[r,w-b]].map(q => toWorld(p, q[0], q[1]));
}
const MIRROR_BACK = 0.87;      // gương hông nằm sau cầu trước chừng này (m)
function mirrorPolys(car, p) {
  const u = car.wb - MIRROR_BACK - 0.05, w = car.W/2;
  return [boxLocal(p, u, u+0.18, -w-0.2, -w), boxLocal(p, u, u+0.18, w, w+0.2)];
}
function wheelPolys(car, p, d) {
  const [dl, dr] = ackermann(car, d), t = car.tr/2;
  return [[0,-t,0],[0,t,0],[car.wb,-t,dl],[car.wb,t,dr]].map(([u,v,a]) => {
    const [x,y] = toWorld(p, u, v);
    return boxLocal({ x, y, h:p.h + a }, -0.32, 0.32, -0.1, 0.1);
  });
}
// Hình chữ nhật xoay: tâm, hướng trục dài a (độ), dài, rộng
const rect = (cx, cy, a, len, wid) => boxLocal({ x:cx, y:cy, h:a*D2R }, -len/2, len/2, -wid/2, wid/2);

export { D2R, CARS, steerAngle, ackermann, advance, toWorld, toLocal, boxLocal, bodyPoly, MIRROR_BACK, mirrorPolys, wheelPolys, rect };
