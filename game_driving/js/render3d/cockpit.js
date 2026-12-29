import { D2R } from "../core/vehicle.js";
import { cabin } from "./car.js";
import { V3, lerp } from "./mesh.js";

/* --- Khoang lái: bố trí theo Kia Seltos (cụm màn hình đôi, vô lăng đáy phẳng, cần số ở bệ giữa) ---
   Hệ xe: u về đầu xe, z lên trên, v sang phải. */
const GEARS = ["P", "R", "N", "D"];
const TILT = 20*D2R, RIM = 0.185;
const MID = 0.03;                                        // tim bệ giữa
const wheelCenter = spec => { const E = cabin(spec).eye; return [E[0]+0.5, E[1]-0.385, E[2]]; };
// Điểm trên mặt vô lăng, x sang phải, y lên trên (chưa xoay)
const wheelPoint = (spec, x, y) => { const c = wheelCenter(spec); return [c[0] + y*Math.sin(TILT), c[1] + y*Math.cos(TILT), c[2] + x]; };
// Núm cần số ở từng nấc: P xa người lái nhất, D gần nhất
const leverKnob = (spec, gear) => [cabin(spec).cowl - 0.52 - GEARS.indexOf(gear)*0.05, 0.855, MID];

function buildCockpit(m, spec, sw, gear) {
  const C = cabin(spec), w = spec.W/2, B = C.belt, H = C.roof, cw = C.cowl, E = C.eye, wi = w-0.17, face = cw-0.43;
  const DARK = "#3a3d44", SILVER = "#a9adb5", GLOSS = "#0b0c0f", BEIGE = "#bdb8ad";
  const wide = (profile, v0, v1, col) => m.loft([0,0.04,0.3,0.5,0.7,0.96,1].map(k => profile.map(([u,z]) => [u, z, lerp(v0,v1,k)])), col);
  const ring = (u, z, v, hw, hh, n = 28) => Array.from({length:n}, (_,i) => { const a = i/n*2*Math.PI, x = Math.cos(a), y = Math.sin(a), p = 0.32;
    return [u, z + Math.sign(y)*Math.pow(Math.abs(y),p)*hh, v + Math.sign(x)*Math.pow(Math.abs(x),p)*hw]; });
  // Tấm bo góc quay mặt về người lái, và viền quanh tấm
  const plate = (u, z, v, hw, hh, col, mat = -2, t = 0.03) => m.use("white", mat).loft([ring(u+t,z,v,hw,hh), ring(u+0.004,z,v,hw,hh), ring(u,z,v,hw-0.004,hh-0.004), ring(u,z,v,0.001,0.001)], col, true);
  const frame = (u, z, v, hw, hh, col = SILVER, r = 0.003) => { const q = ring(u,z,v,hw,hh,36); m.use("white", 0.8).tube([...q, q[0], q[1]], r, col, 5); };
  const panel = (tex, u, z, v, hw, hh) => m.use(tex, -1).quad([u,z-hh,v-hw],[u,z-hh,v+hw],[u,z+hh,v+hw],[u,z+hh,v-hw], "#ffffff", [[0,1],[1,1],[1,0],[0,0]]);

  // Táp-lô: mặt trên mềm, thân dưới
  m.use("leather", -2);
  wide([[cw+0.02,B-0.02],[cw-0.08,B+0.005],[cw-0.26,B-0.005],[cw-0.37,B-0.035],[cw-0.4,B-0.09]], -w+0.07, w-0.07, "#666a73");
  wide([[cw-0.4,B-0.09],[cw-0.39,B-0.2],[cw-0.4,B-0.3],[cw-0.32,B-0.5],[cw-0.2,0.3]], -w+0.07, w-0.07, DARK);
  // Cụm màn hình đôi liền khối
  plate(face-0.03, B-0.028, -0.18, 0.425, 0.086, GLOSS, 0.4, 0.06); frame(face-0.031, B-0.028, -0.18, 0.425, 0.086, "#7d828b");
  panel("cluster", face-0.034, B-0.028, -0.405, 0.18, 0.069);
  panel("screen", face-0.034, B-0.028, 0.075, 0.152, 0.071);
  // Nẹp bạc và ốp đen bóng phía ghế phụ
  m.use("white", 0.6).box(face-0.012, face+0.05, B-0.13, B-0.095, 0.26, w-0.21, SILVER);
  m.use("white", 0.4).box(face-0.006, face+0.05, B-0.175, B-0.13, 0.24, w-0.21, GLOSS);
  // Cửa gió giữa, nút đèn khẩn cấp ở giữa hai cửa gió
  const zv = B-0.158;
  plate(face-0.016, zv, MID, 0.2, 0.036, GLOSS); frame(face-0.018, zv, MID, 0.2, 0.036);
  m.use("white", -2);
  for (const s of [-1,1]) for (const dz of [-0.014,0,0.014]) m.box(face-0.021, face-0.015, zv+dz-0.003, zv+dz+0.003, MID+s*0.11-0.066, MID+s*0.11+0.066, "#4d5159");
  plate(face-0.022, zv, MID, 0.021, 0.025, "#c2281f", -1, 0.01);
  { const u = face-0.024, P = (a, r) => [u, zv-0.003+r*Math.cos(a), MID+r*Math.sin(a)], t = 2*Math.PI/3; m.use("white",-1).tube([P(0,0.012),P(t,0.012),P(2*t,0.012),P(0,0.012)], 0.0014, "#ffffff", 4); }
  // Cửa gió hai bên
  for (const s of [-1,1]) {
    const v = s*(w-0.135), z = B-0.105;
    plate(face-0.012, z, v, 0.04, 0.075, GLOSS); frame(face-0.014, z, v, 0.04, 0.075, SILVER, 0.005);
    m.use("white", -2); for (let k = -2; k <= 2; k++) m.box(face-0.018, face-0.012, z+k*0.024-0.003, z+k*0.024+0.003, v-0.032, v+0.032, "#4d5159");
  }
  // Nút khởi động
  m.use("white", 0.6).blob([face-0.012, B-0.155, -0.2], 0.012, 0.021, 0.021, "#8d929b"); m.use("white", -2).blob([face-0.02, B-0.155, -0.2], 0.008, 0.016, 0.016, "#17181b");
  // Bảng điều hòa: hàng nút, dải bạc với hai núm
  const zc = B-0.222;
  plate(face-0.014, zc, MID, 0.135, 0.022, GLOSS);
  m.use("white", -1); for (let k = -5; k <= 5; k++) if (Math.abs(k) > 1) m.box(face-0.017, face-0.014, zc-0.004, zc+0.004, MID+k*0.022-0.006, MID+k*0.022+0.006, "#6f7784");
  m.box(face-0.017, face-0.014, zc-0.009, zc+0.009, MID-0.028, MID+0.028, "#17324d");
  m.use("white", 0.5).box(face-0.018, face+0.02, zc-0.047, zc-0.025, MID-0.135, MID+0.135, SILVER);
  for (const s of [-1,1]) m.use("white", 0.7).blob([face-0.026, zc-0.036, MID+s*0.105], 0.014, 0.013, 0.013, "#202227");

  // Bệ giữa: thành hai bên bạc, mặt đen bóng
  const top = 0.665, k0 = leverKnob(spec, "P"), k3 = leverKnob(spec, "D"), gu = (k0[0]+k3[0])/2 - 0.03;
  m.use("leather", -2).box(E[0]-0.35, face+0.05, 0.3, top-0.012, MID-0.125, MID+0.125, DARK);
  m.use("white", 0.4).box(gu-0.17, face+0.02, top-0.012, top, MID-0.12, MID+0.12, GLOSS);
  for (const s of [-1,1]) m.use("white", 0.6).box(gu-0.17, face+0.01, top-0.02, top+0.006, MID+s*0.122-0.006, MID+s*0.122+0.006, SILVER);
  // Khung bạc quanh cần số, bảng P R N D bên trái cần
  const flat = (u, v, hu, hv, z, n = 32) => Array.from({length:n}, (_,i) => { const a = i/n*2*Math.PI, x = Math.cos(a), y = Math.sin(a); return [u + Math.sign(y)*Math.pow(Math.abs(y),0.4)*hu, z, v + Math.sign(x)*Math.pow(Math.abs(x),0.4)*hv]; });
  { const q = flat(gu, MID+0.01, 0.125, 0.075, top+0.004); m.use("white", 0.9).tube([...q, q[0], q[1]], 0.006, "#c9cdd4", 6); }
  m.use("gearsel", -1).quad([gu-0.1,top+0.004,MID-0.058],[gu-0.1,top+0.004,MID-0.026],[gu+0.1,top+0.004,MID-0.026],[gu+0.1,top+0.004,MID-0.058], "#ffffff", [[0,1],[1,1],[1,0],[0,0]]);
  for (const s of [-1,1]) for (const du of [-0.05,0.03]) m.use("white", -2).box(gu+du-0.03, gu+du+0.03, top, top+0.006, MID+s*0.103-0.011, MID+s*0.103+0.011, "#2b2e34");
  // Cần số: bọc da, cổ bạc, núm
  const kn = leverKnob(spec, gear), foot = lerp(gu, kn[0], 0.35), v = MID+0.014;
  m.use("leather", -2).loft([flat(gu,v,0.075,0.04,top+0.004,16), flat(lerp(gu,foot,0.5),v,0.055,0.032,top+0.04,16), flat(foot,v,0.028,0.02,top+0.08,16), flat(lerp(foot,kn[0],0.45),v,0.013,0.012,top+0.115,16)], "#33363c", true);
  m.use("white", 0.8).tube([[lerp(foot,kn[0],0.4),top+0.11,v],[lerp(foot,kn[0],0.85),kn[1]-0.03,v]], [0.012,0.016], "#b4b8c0", 10);
  m.use("leather", -2).loft([flat(kn[0],v,0.02,0.018,kn[1]-0.035,16), flat(kn[0],v,0.034,0.027,kn[1]-0.005,16), flat(kn[0]+0.003,v,0.036,0.029,kn[1]+0.018,16), flat(kn[0]+0.004,v,0.026,0.021,kn[1]+0.032,16), flat(kn[0]+0.004,v,0.001,0.001,kn[1]+0.034,16)], "#4a4e56", true);
  { const q = flat(kn[0]+0.003,v,0.035,0.028,kn[1]+0.012,20); m.use("white", 0.9).tube([...q, q[0], q[1]], 0.003, "#d2d6dc", 5); }
  // Tựa tay có đường chỉ
  m.use("leather", -2).loft([[E[0]-0.35,0.7],[E[0]+0.02,0.715],[E[0]+0.14,0.71],[E[0]+0.17,0.66]].map(([u,z]) => [-1,-0.8,0,0.8,1].map(k => [u, z - (Math.abs(k) === 1 ? 0.05 : 0), MID+k*0.115])), "#50545c");
  for (const s of [-1,1]) m.use("white", -2).tube([[E[0]-0.3,0.705,MID+s*0.075],[E[0]+0.13,0.713,MID+s*0.075]], 0.0015, "#aeb3bb", 4);
  // Bàn đạp phanh và ga
  m.use("white", -2).box(cw-0.32, cw-0.3, 0.4, 0.46, E[2]-0.02, E[2]+0.09, "#3c3f45"); m.box(cw-0.3, cw-0.28, 0.34, 0.47, E[2]+0.15, E[2]+0.2, "#3c3f45");

  // Ốp cửa: tay mở bạc, cụm nút kính, đường chỉ
  for (const s of [-1,1]) {
    m.use("leather", -2).loft([C.tail, E[0]-0.2, E[0]+0.3, cw-0.3, cw].map(u => [[u,B+0.005,s*(w-0.06)],[u,B,s*(w-0.11)],[u,B-0.06,s*(w-0.14)],[u,B-0.22,s*(w-0.1)],[u,B-0.27,s*(w-0.19)],[u,B-0.34,s*(w-0.17)],[u,0.3,s*(w-0.1)]]), "#43474e");
    m.use("white", -2).tube([[E[0]-0.2,B-0.012,s*(w-0.085)],[cw-0.02,B-0.008,s*(w-0.085)]], 0.014, "#0d0e10", 6);
    m.use("white", 0.5).tube([[E[0]-0.1,B-0.15,s*(w-0.135)],[E[0]+0.35,B-0.1,s*(w-0.14)],[cw-0.35,B-0.07,s*(w-0.14)]], 0.006, SILVER, 6);
    m.use("white", 0.9).tube([[E[0]+0.22,B-0.13,s*(w-0.17)],[E[0]+0.36,B-0.1,s*(w-0.185)],[E[0]+0.45,B-0.075,s*(w-0.15)]], [0.009,0.012,0.012], "#c9cdd4", 8);
    m.use("white", 0.3).box(E[0]+0.2, E[0]+0.42, B-0.268, B-0.258, s*(w-0.17)-0.03, s*(w-0.17)+0.03, GLOSS);
    for (const du of s < 0 ? [0.24,0.3,0.36] : [0.3]) m.use("white", -2).box(E[0]+du, E[0]+du+0.035, B-0.258, B-0.25, s*(w-0.17)-0.018, s*(w-0.17)+0.018, "#565b64");
  }
  // Cột A sáng màu, cột B, C và viền kính
  for (const s of [-1,1]) {
    m.use("white", -2);
    m.tube([[cw+0.02,B-0.02,s*(w-0.045)],[lerp(cw,C.roofF,0.5),lerp(B,H,0.53),s*(lerp(w-0.07,wi,0.5))],[C.roofF-0.02,H,s*wi]], [0.042,0.036,0.044], BEIGE, 8);
    m.use("leather", -2).tube([[E[0]-0.34,B-0.05,s*(w-0.07)],[E[0]-0.4,H,s*(wi-0.01)]], 0.06, "#1d1f23", 8);
    m.tube([[C.tail,B,s*(w-0.1)],[C.roofR,H,s*wi]], 0.11, "#232529", 8);
    m.use("white", -2).tube([[C.roofF-0.02,H,s*wi],[(C.roofF+C.roofR)/2,H+0.012,s*wi],[C.roofR,H,s*wi]], 0.04, BEIGE, 8);
  }
  m.tube([[C.roofF-0.02,H,-wi],[C.roofF+0.015,H+0.008,0],[C.roofF-0.02,H,wi]], 0.028, BEIGE, 8);
  m.tube([[C.roofR,H,-wi],[C.roofR,H+0.01,0],[C.roofR,H,wi]], 0.04, "#1d1f23", 8);
  m.tube([[C.tail,B+0.01,-w+0.1],[C.tail,B+0.02,w-0.1]], 0.022, "#141518", 6);
  m.use("white", -2).loft([C.roofR, lerp(C.roofR,C.roofF,0.5), C.roofF-0.02].map((u,i) => [-1,-0.6,0,0.6,1].map(k => [u, H+0.012+0.035*(1-k*k)*(i===1?1:0.5), k*wi])), BEIGE);
  for (const s of [-1,1]) m.box(C.roofF-0.07,C.roofF-0.01,H-0.002,H+0.012,s*0.2,s*0.52,"#b5b0a5");  // tấm che nắng
  // Gạt mưa
  m.use("white", 0.2).tube([[cw+0.07,B+0.0,-0.62],[cw+0.0,B+0.025,-0.02]], 0.009, "#0a0a0b", 6).tube([[cw+0.07,B+0.0,0.04],[cw+0.0,B+0.025,0.62]], 0.009, "#0a0a0b", 6);
  // Ghế
  m.use("leather", -2);
  for (const v of [E[2],-E[2]]) {
    const u = E[0]-0.27;
    m.loft([[0.42,u+0.06,0.24],[0.7,u,0.25],[B,u-0.05,0.23],[B+0.06,u-0.07,0.13]].map(([z,uu,hw]) => [[uu+0.05,z,v-hw],[uu-0.02,z,v-hw*0.6],[uu-0.03,z,v],[uu-0.02,z,v+hw*0.6],[uu+0.05,z,v+hw],[uu-0.12,z,v+hw*0.7],[uu-0.12,z,v-hw*0.7]]), "#5b5c58", true);
    m.blob([u-0.09,B+0.19,v], 0.06, 0.1, 0.12, "#3a3c43");
  }
  // Đệm ghế phụ nhìn thấy khi liếc xuống
  m.loft([[E[0]-0.2,0.6],[E[0]+0.1,0.61],[E[0]+0.28,0.6],[E[0]+0.32,0.5]].map(([u,z]) => [-1,-0.75,0,0.75,1].map(k => [u, z + (Math.abs(k) === 1 ? 0.03 : 0), -E[2]+0.02+k*0.24])), "#6d6e69");
  const bench = C.tail+0.22;
  m.box(bench,bench+0.13,0.45,B-0.05,-w+0.14,w-0.14,"#31333a");
  for (const v of [-0.45,0.45]) m.blob([bench+0.06,B+0.07,v], 0.06, 0.1, 0.13, "#3a3c43");
  m.box(C.tail,bench+0.02,B-0.07,B-0.04,-w+0.1,w-0.1,"#26282c");

  buildWheelRim(m, spec, sw);
}

// Vô lăng ba chấu, đáy phẳng
function buildWheelRim(m, spec, sw) {
  const cen = wheelCenter(spec), U = [Math.sin(TILT), Math.cos(TILT), 0], F = [Math.cos(TILT), -Math.sin(TILT), 0], c = Math.cos(sw*D2R), s = Math.sin(sw*D2R);
  // (x, y) trên mặt vô lăng khi thẳng lái; d: chiều sâu về phía trước
  const at = (x, y, d = 0) => { const X = x*c + y*s, Y = y*c - x*s; return [cen[0] + F[0]*d + U[0]*Y, cen[1] + F[1]*d + U[1]*Y, cen[2] + X]; };
  const rad = a => Math.cos(a) < 0 ? Math.min(RIM, 0.158/-Math.cos(a)) : RIM;
  const rim = (a0, a1, r, col, n = 14) => m.tube(Array.from({length:n+1}, (_,i) => { const a = lerp(a0,a1,i/n), q = rad(a); return at(q*Math.sin(a), q*Math.cos(a)); }), r, col, 12);
  m.use("leather", -2); for (let k = 0; k < 4; k++) rim(k*Math.PI/2, (k+1)*Math.PI/2, 0.0175, "#3b3e45");
  m.use("white", -2); rim(-0.04, 0.04, 0.0185, "#d33a27", 3);          // vạch đánh dấu đỉnh vô lăng, giúp đếm vòng
  // Tấm phẳng theo đường viền, có cạnh dày
  const slab = (pts, d, col, mat = -2, t = 0.018) => { m.use("white", mat); const a = pts.map(p => at(p[0],p[1],d)), b = pts.map(p => at(p[0],p[1],d+t));
    for (let i = 1; i < a.length-1; i++) m.tri(a[0], a[i], a[i+1], col); a.forEach((p,i) => { const j = (i+1) % a.length; m.quad(p, a[j], b[j], b[i], col); }); };
  for (const k of [-1,1]) {
    slab([[k*0.05,0.03],[k*0.176,0.024],[k*0.172,-0.03],[k*0.05,-0.024]], 0.004, "#17181b");             // chấu ngang
    slab([[k*0.074,0.022],[k*0.152,0.018],[k*0.149,-0.022],[k*0.078,-0.018]], -0.002, "#8e939c", 0.4, 0.008);   // cụm nút viền bạc
    slab([[k*0.078,0.018],[k*0.148,0.014],[k*0.145,-0.018],[k*0.082,-0.014]], -0.005, "#141519", -2, 0.004);
    for (const [x,y] of [[0.095,0.006],[0.114,0.005],[0.133,0.004],[0.1,-0.008],[0.126,-0.009]]) slab([[k*x-0.006,y+0.003],[k*x+0.006,y+0.003],[k*x+0.006,y-0.003],[k*x-0.006,y-0.003]], -0.007, "#a3a9b3", -1, 0.002);
    slab([[k*0.03,-0.045],[k*0.046,-0.04],[k*0.062,-0.158],[k*0.044,-0.158]], 0.002, "#a9adb5", 0.5);       // chấu chữ V bạc
  }
  slab([[-0.046,-0.142],[0.046,-0.142],[0.05,-0.16],[-0.05,-0.16]], 0.002, "#a9adb5", 0.5);
  // Mặt còi bo tròn, phù hiệu trơn
  const pad = (hx, hy, d) => Array.from({length:24}, (_,i) => { const a = i/24*2*Math.PI, x = Math.cos(a), y = Math.sin(a), q = 0.6; return at(Math.sign(x)*Math.pow(Math.abs(x),q)*hx*(y < 0 ? 0.9 : 1), Math.sign(y)*Math.pow(Math.abs(y),q)*hy, d); });
  m.use("leather", -2).loft([pad(0.066,0.056,0.03), pad(0.068,0.058,-0.004), pad(0.06,0.05,-0.02), pad(0.03,0.025,-0.027), pad(0.001,0.001,-0.028)], "#454952", true);
  { const q = Array.from({length:22}, (_,i) => { const a = i/20*2*Math.PI; return at(0.024*Math.cos(a), 0.008+0.012*Math.sin(a), -0.0275); }); m.use("white", 0.9).tube(q, 0.0016, "#d5d9df", 5); }
  // Trục lái, cần xi nhan và gạt mưa (không xoay theo vô lăng)
  m.use("white", -2).tube([cen, V3.add(cen, V3.mul(F,0.25))], 0.04, "#101114");
  for (const k of [-1,1]) m.tube([[cen[0]+0.06,cen[1]+0.02,cen[2]+k*0.04],[cen[0]+0.055,cen[1]+0.045,cen[2]+k*0.2]], [0.009,0.012], "#1b1c20", 8);
}

export { GEARS, RIM, wheelCenter, wheelPoint, leverKnob, buildCockpit };
