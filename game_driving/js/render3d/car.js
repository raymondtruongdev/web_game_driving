import { MIRROR_BACK } from "../core/vehicle.js";
import { Mesh, lerp } from "./mesh.js";

/* --- Xe --- */
/* Mắt và gương hông đặt như sedan thật: gương cách mắt chừng 0,7 m về phía trước. Nhờ vậy khi mép dưới gương trái
   vừa trùng vạch dừng thì đầu xe còn cách vạch khoảng 0,3 m (bài thi cho phép 0,5 m). Đổi eye hay mirror thì phải tính lại mức này. */
function cabin(spec) {
  const cowl = spec.wb - 0.42, roofF = cowl - 0.72;
  const S = { cowl, roofF, roofR:0.2, tail:-0.42, belt:0.95, roof:spec.H || 1.47, ...spec.shape };
  // doorB: tim cột giữa ở chân kính, ngang tựa lưng ghế trước; doorQ: thanh chia kính ở cuối cửa sau
  return { ...S, doorB:S.roofF - (spec.doors === 2 ? 0.75 : 0.57), doorQ:S.tail + 0.48, eye:[roofF-0.45, 1.21, -0.37], mirror:[spec.wb - MIRROR_BACK, 0.995, spec.W/2 + 0.14] };
}

// Mặt trên thân xe (nắp ca-pô, hông, cốp) ở vị trí dọc u; phần giữa xe còn vồng thêm 0,035 m
const HOOD_CROWN = 0.035;
function bodyTop(spec, u) {
  const C = cabin(spec), f = spec.wb+spec.fo, r = -spec.ro, B = C.belt;
  return u > C.cowl ? B - 0.24*Math.pow((u-C.cowl)/(f-C.cowl),2) - 0.015 : u < C.tail ? B+0.02 - 0.08*Math.pow((C.tail-u)/(C.tail-r+0.01),3) : B;
}
// Vỏ xe ngoài (dùng cho cả xe đỗ và xe người chơi)
function buildBody(m, spec, col) {
  const C = cabin(spec), w = spec.W/2, f = spec.wb+spec.fo, r = -spec.ro, B = C.belt, mid = (f+r)/2, half = (f-r)/2;
  const top = u => bodyTop(spec, u), R = spec.r || 0.31, arch = R + 0.1, k0 = B/0.95;      // k0: đèn cao theo thân xe
  const bot = u => Math.max(0.27, ...[0,spec.wb].map(a => Math.abs(u-a) < arch ? R+Math.sqrt(arch*arch-(u-a)**2) : 0));
  const wid = u => w * (1 - 0.14*Math.pow(Math.abs(u-mid)/half, 8));
  const us = []; for (let i = 0; i <= 90; i++) us.push(r + (f-r)*i/90);
  m.use("white", 0.9);
  for (const s of [-1,1]) m.loft(us.map(u => { const a = wid(u), t = top(u), b = bot(u);
    return [[u,b,s*(a-0.06)], [u,b+0.05,s*(a-0.01)], [u,lerp(b,t,0.5),s*a], [u,t-0.11,s*a], [u,t-0.035,s*(a-0.025)], [u,t,s*(a-0.09)]]; }), col);
  const deck = list => m.loft(list.map(u => { const a = wid(u)-0.09, t = top(u);
    return [-1,-0.66,-0.33,0,0.33,0.66,1].map(k => [u, t + HOOD_CROWN*(1-k*k), k*a]); }), col);
  deck(us.filter(u => u >= C.cowl-0.05)); deck(us.filter(u => u <= C.tail+0.03));
  m.use("white", 0).box(C.cowl-0.04, C.cowl+0.02, 0.35, B-0.005, -w+0.08, w-0.08, "#101113");
  for (const u of [r,f]) { const a = wid(u), t = top(u);
    m.loft([0.3,0.45,t-0.06,t].map((z,i) => [-1,-0.5,0,0.5,1].map(k => [u + (u>0?1:-1)*(i===1||i===2?0.03:0)*(1-k*k*0.6), z, k*(a-(i===0||i===3?0.07:0))])), col); }
  m.use("white", -1);
  for (const s of [-1,1]) {
    m.box(f-0.04,f+0.035,0.56*k0,0.66*k0,s*(w-0.52),s*(w-0.2),"#eef4ff");
    m.box(r-0.035,r+0.04,0.74*k0,0.88*k0,s*(w-0.45),s*(w-0.14),"#b91c14");
  }
  m.use("white", 0.3).box(f-0.02,f+0.04,0.36,0.52,-0.4,0.4,"#15171a");
  m.box(r-0.042,r+0.01,0.55,0.68,-0.26,0.26,"#f2f2ee");
  m.use("white", 0).box(r+0.12,f-0.12,0.22,0.3,-w+0.1,w-0.1,"#121314");
  const two = spec.doors === 2;                          // xe chỉ có một cửa mỗi bên
  for (const s of [-1,1]) {  // ốp sườn, khe cửa, tay nắm
    const v0 = s*(w-0.02), v1 = s*(w+0.006);
    m.box(0.44,spec.wb-0.44,0.27,0.42,v0,v1,"#1d1f23");
    for (const u of two ? [C.doorB, C.cowl] : [C.doorQ, C.doorB, C.cowl]) m.box(u,u+0.012,Math.max(0.42,bot(u)+0.01,bot(u+0.012)+0.01),B-0.05,v0,s*(w+0.002),"#24262b");      // khe cửa dừng trên hốc bánh
    m.use("white", 0.8);
    for (const u of two ? [C.doorB+0.13] : [C.doorQ+0.12, C.doorB+0.13]) m.box(u,u+0.15,B-0.17,B-0.14,v0,s*(w+0.025),"#d9dde2");
    m.use("white", 0);
  }
}
// Xe đỗ: thêm kính, nóc, gương
function buildParked(m, spec, col, roofCol = col) {
  if (spec.moto) return buildScooter(m, spec, col);
  const C = cabin(spec), w = spec.W/2, B = C.belt, H = C.roof, wi = w-0.2, mo = spec.mirrorOut ?? 0.25, mu = spec.shape ? spec.wb-MIRROR_BACK+0.04 : C.cowl-0.1;
  buildBody(m, spec, col);
  m.use("white", 1.4);
  const ring = (z, f, b, a) => [[f,z,-a*0.8],[f+0.06,z,0],[f,z,a*0.8],[f-0.1,z,a],[b+0.1,z,a],[b,z,a*0.8],[b-0.05,z,0],[b,z,-a*0.8],[b+0.1,z,-a],[f-0.1,z,-a]];
  m.loft([ring(B-0.02,C.cowl,C.tail,w-0.07), ring(lerp(B,H,0.55),lerp(C.cowl,C.roofF,0.55),lerp(C.tail,C.roofR,0.55),w-0.13), ring(H-0.03,C.roofF,C.roofR,wi)], "#141c26", true);
  m.use("white", 0.9).loft([C.roofR,(C.roofR+C.roofF)/2,C.roofF].map((u,i) => [-1,-0.6,0,0.6,1].map(k => [u, H-0.03 + 0.05*(1-k*k) + (i===1?0.015:0), k*wi])), roofCol);
  for (const s of [-1,1]) {
    m.tube([[C.cowl,B,s*(w-0.07)],[C.roofF,H-0.03,s*wi]], 0.03, col, 6);
    m.tube([[C.tail,B,s*(w-0.07)],[C.roofR,H-0.03,s*wi]], 0.06, col, 6);
    // Cột giữa và thanh chia ô kính cuối: dải đen ốp sát mặt kính. rows: [độ cao 0..1, u mép sau, u mép trước]
    const side = k => s*((k < 0.55 ? lerp(w-0.07, w-0.13, k/0.55) : lerp(w-0.13, wi, (k-0.55)/0.45)) + 0.006), zk = k => { const mid = lerp(B,H,0.55); return k < 0.55 ? lerp(B-0.02, mid, k/0.55) : lerp(mid, H-0.03, (k-0.55)/0.45); };
    const band = (u0, u1, hw0, hw1, c = "#0c0d0f") => m.use("white", 0.5).loft([0,0.55,1].map(k => { const u = lerp(u0,u1,k), hw = lerp(hw0,hw1,k), z = zk(k), v = side(k); return [[u-hw,z,v-s*0.02],[u-hw,z,v],[u,z,v+s*0.002],[u+hw,z,v],[u+hw,z,v-s*0.02]]; }), c);
    band(C.doorB, C.doorB-0.045, 0.055, 0.045);
    if (spec.doors !== 2) band(C.doorQ+0.02, Math.max(C.doorQ+0.05, C.roofR+0.12), 0.03, 0.02);
    for (const k of [0.03, 0.97]) m.use("white", 0.3).tube([[lerp(C.tail,C.roofR,k)+0.1,zk(k),side(k)],[lerp(C.cowl,C.roofF,k)-0.1,zk(k),side(k)]], 0.011, "#0c0d0f", 5);       // gioăng chân kính và mép nóc
    m.use("white", 0.9);
    m.blob([mu, B+0.08, s*(w+mo-0.13)], 0.07, 0.08, 0.13, col);
    m.tube([[mu,B,s*(w-0.04)],[mu,B+0.05,s*(w+mo-0.19)]], 0.025, "#15171a", 6);
  }
  const wm = new Mesh(), t = spec.tr/2, R = spec.r || 0.31;
  for (const u of [0, spec.wb]) m.use("white", 0).box(u-R-0.09, u+R+0.09, 0.28, Math.min(2*R+0.12, bodyTop(spec,u)-0.05), -t+0.13, t-0.13, "#0b0c0d");      // lòng hốc bánh, khỏi nhìn xuyên qua gầm
  for (const [u,v] of [[0,-t],[0,t],[spec.wb,-t],[spec.wb,t]]) buildWheel(wm,u,v,0,0,spec.r);
  m.append(wm, { x:0, y:0, h:0 });
}
// Xe tay ga dựng trên chân chống: hai bánh, yếm, sàn để chân, yên, tay lái, gương
function buildScooter(m, spec, col) {
  const f = spec.wb + spec.fo, r = -spec.ro, w = spec.W/2, R = spec.r, H = spec.H, dark = "#17181b", oval = (u, z, a, b) => Array.from({ length:14 }, (_, i) => { const t = i/14*2*Math.PI; return [u, z + b*Math.sin(t), a*Math.cos(t)]; });
  const wm = new Mesh(); for (const u of [0, spec.wb]) buildWheel(wm, u, 0, 0, 0, R, 0.42); m.append(wm, { x:0, y:0, h:0 });
  m.use("white", 0.9);
  m.loft([[r+0.02,0.74,0.02,0.02],[r+0.12,0.72,0.1,0.08],[-0.05,0.66,0.15,0.13],[0.3,0.56,0.16,0.16],[0.5,0.42,0.13,0.1]].map(q => oval(...q)), col, true);      // đuôi và thân
  m.loft([[0.42,0.32,0.15,0.05],[0.85,0.32,0.16,0.05]].map(q => oval(...q)), dark, true);                                                                          // sàn để chân
  m.loft([[0.28,0.85],[0.34,0.95],[0.6,1.03],[0.9,1.0]].map(([z, u]) => [-1,-0.5,0,0.5,1].map(k => [u - 0.26*Math.max(0, z-0.3) + 0.1*(1-k*k), z, k*(z > 0.8 ? 0.15 : 0.21)])), col);  // yếm, mặt ngoài
  m.loft([[0.28,0.83],[0.34,0.93],[0.6,1.01],[0.9,0.98]].map(([z, u]) => [1,0.5,0,-0.5,-1].map(k => [u - 0.26*Math.max(0, z-0.3) + 0.07*(1-k*k), z, k*(z > 0.8 ? 0.15 : 0.21)])), dark); // yếm, mặt trong
  m.blob([spec.wb, R+0.12, 0], 0.27, 0.17, 0.075, col);                                                                                                              // chắn bùn trước
  m.tube([[spec.wb,R,0.075],[1.0,0.72,0.06]], 0.022, "#8a9099", 6); m.tube([[spec.wb,R,-0.075],[1.0,0.72,-0.06]], 0.022, "#8a9099", 6);
  m.blob([0.9, 0.93, 0], 0.13, 0.1, 0.16, col); m.use("white", -1).blob([1.0, 0.92, 0], 0.045, 0.05, 0.09, "#eef4ff");                                              // đầu xe, đèn pha
  m.box(r, r+0.04, 0.69, 0.77, -0.07, 0.07, "#b91c14"); m.use("white", 0.3).box(r+0.03, r+0.05, 0.42, 0.56, -0.1, 0.1, "#f2f2ee");
  m.blob([0.18, 0.76, 0], 0.4, 0.07, 0.14, dark);                                                                                                                    // yên
  m.tube([[0.8,0.97,-w+0.02],[0.86,0.97,0],[0.8,0.97,w-0.02]], 0.02, dark, 6);
  for (const s of [-1,1]) { m.tube([[0.83,0.97,s*0.2],[0.8,H-0.05,s*0.27]], 0.008, dark, 5); m.blob([0.8, H-0.05, s*0.27], 0.015, 0.05, 0.06, dark); }
  m.tube([[0.05,R,0.13],[-0.35,R+0.1,0.15]], 0.05, "#3a3d42", 8);                                                                                                  // ống xả
}
function buildWheel(m, u, v, ang, roll, R = 0.31, thick = 1) {
  const q = R/0.31, c = Math.cos(ang), s = Math.sin(ang), n = 26;
  const P = (a, rad, side) => { const du = q*rad*Math.cos(a), dv = side*thick; return [u + du*c - dv*s, R + q*rad*Math.sin(a), v + du*s + dv*c]; };
  const ring = (rad, side) => Array.from({length:n}, (_,i) => P(i/n*2*Math.PI, rad, side));
  m.use("white", 0.15).loft([ring(0.205,-0.105), ring(0.285,-0.11), ring(0.31,-0.075), ring(0.31,0.075), ring(0.285,0.11), ring(0.205,0.105)], "#18191c", true);
  for (const side of [-1,1]) {
    m.use("white", 0.9).loft([ring(0.205,side*0.108), ring(0.185,side*0.085)], "#b9bfc8", true);
    for (let i = 0; i < n; i++) m.tri(P(i/n*2*Math.PI,0.185,side*0.06),P((i+1)/n*2*Math.PI,0.185,side*0.06),P(0,0,side*0.06),"#2a2c31");
    for (let k = 0; k < 5; k++) { const a = k/5*2*Math.PI - roll;
      m.quad(P(a-0.34,0.04,side*0.096),P(a-0.13,0.19,side*0.096),P(a+0.13,0.19,side*0.096),P(a+0.34,0.04,side*0.096),"#c5cad2"); }
    m.blob(P(0,0,side*0.095), 0.045, 0.045, 0.025, "#d5d9df", 0, 0, 8);
  }
}

export { cabin, HOOD_CROWN, bodyTop, buildBody, buildParked, buildWheel };
