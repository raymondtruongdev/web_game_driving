import { D2R } from "../core/vehicle.js";
import { HOOD_CROWN, cabin } from "./car.js";
import { V3, lerp } from "./mesh.js";

/* --- Khoang lái: bố trí theo Kia Seltos (cụm màn hình đôi, vô lăng đáy phẳng, cần số ở bệ giữa) ---
   Hệ xe: u về đầu xe, z lên trên, v sang phải. */
const GEARS = ["P", "R", "N", "D"];
const TILT = 20*D2R, RIM = 0.185;
const MID = 0.03;                                        // tim bệ giữa
const wheelCenter = spec => { const E = cabin(spec).eye; return [E[0]+0.5, E[1]-0.335, E[2]]; };
// Điểm trên mặt vô lăng, x sang phải, y lên trên (chưa xoay)
const wheelPoint = (spec, x, y) => { const c = wheelCenter(spec); return [c[0] + y*Math.sin(TILT), c[1] + y*Math.cos(TILT), c[2] + x]; };
// Núm cần số ở từng nấc: P xa người lái nhất, D gần nhất
const leverKnob = (spec, gear) => [cabin(spec).cowl - 0.52 - GEARS.indexOf(gear)*0.05, 0.855, MID];

// Màn hình giữa: tâm, nửa bề ngang, nửa chiều cao
const centerScreen = spec => { const C = cabin(spec); return { c:[C.cowl-0.464, C.belt-0.028, 0.075], hw:0.152, hh:0.071 }; };
const PLATE = 0.665;                                     // độ cao mặt bệ giữa
const plateCenter = spec => (leverKnob(spec, "P")[0] + leverKnob(spec, "D")[0])/2 - 0.03;
const flat = (u, v, hu, hv, z, n = 32) => Array.from({length:n}, (_,i) => { const a = i/n*2*Math.PI, x = Math.cos(a), y = Math.sin(a); return [u + Math.sign(y)*Math.pow(Math.abs(y),0.4)*hu, z, v + Math.sign(x)*Math.pow(Math.abs(x),0.4)*hv]; });

// Phần đứng yên của khoang lái: chỉ cần dựng một lần cho mỗi xe
function buildCabin(m, spec) {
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
  const S = centerScreen(spec); panel("screen", ...S.c, S.hw, S.hh);
  // Nẹp bạc và ốp đen bóng phía ghế phụ
  m.use("white", 0.6).box(face-0.012, face+0.05, B-0.13, B-0.095, 0.26, w-0.27, SILVER);
  m.use("white", 0.4).box(face-0.006, face+0.05, B-0.175, B-0.13, 0.24, w-0.27, GLOSS);
  // Cửa gió giữa, nút đèn khẩn cấp ở giữa hai cửa gió
  const zv = B-0.158;
  plate(face-0.016, zv, MID, 0.2, 0.036, GLOSS); frame(face-0.018, zv, MID, 0.2, 0.036);
  m.use("white", -2);
  for (const s of [-1,1]) for (const dz of [-0.014,0,0.014]) m.box(face-0.021, face-0.015, zv+dz-0.003, zv+dz+0.003, MID+s*0.11-0.066, MID+s*0.11+0.066, "#4d5159");
  plate(face-0.022, zv, MID, 0.021, 0.025, "#c2281f", -1, 0.01);
  { const u = face-0.024, P = (a, r) => [u, zv-0.003+r*Math.cos(a), MID+r*Math.sin(a)], t = 2*Math.PI/3; m.use("white",-1).tube([P(0,0.012),P(t,0.012),P(2*t,0.012),P(0,0.012)], 0.0014, "#ffffff", 4); }
  // Cửa gió hai bên
  for (const s of [-1,1]) {
    const v = s*(w-0.205), z = B-0.105;             // chừa đủ chỗ để không chìm vào ốp cửa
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
  const top = PLATE, gu = plateCenter(spec);
  m.use("leather", -2).box(E[0]-0.35, face+0.05, 0.3, top-0.012, MID-0.125, MID+0.125, DARK);
  m.use("white", 0.4).box(gu-0.17, face+0.02, top-0.012, top, MID-0.12, MID+0.12, GLOSS);
  for (const s of [-1,1]) m.use("white", 0.6).box(gu-0.17, face+0.01, top-0.02, top+0.006, MID+s*0.122-0.006, MID+s*0.122+0.006, SILVER);
  // Khung bạc quanh cần số, bảng P R N D bên trái cần
  { const q = flat(gu, MID+0.01, 0.125, 0.075, top+0.004); m.use("white", 0.9).tube([...q, q[0], q[1]], 0.006, "#c9cdd4", 6); }
  m.use("gearsel", -1).quad([gu-0.1,top+0.004,MID-0.058],[gu-0.1,top+0.004,MID-0.026],[gu+0.1,top+0.004,MID-0.026],[gu+0.1,top+0.004,MID-0.058], "#ffffff", [[0,1],[1,1],[1,0],[0,0]]);
  for (const s of [-1,1]) for (const du of [-0.05,0.03]) m.use("white", -2).box(gu+du-0.03, gu+du+0.03, top, top+0.006, MID+s*0.103-0.011, MID+s*0.103+0.011, "#2b2e34");
  // Tựa tay có đường chỉ
  m.use("leather", -2).loft([[E[0]-0.35,0.7],[E[0]+0.02,0.715],[E[0]+0.14,0.71],[E[0]+0.17,0.66]].map(([u,z]) => [-1,-0.8,0,0.8,1].map(k => [u, z - (Math.abs(k) === 1 ? 0.05 : 0), MID+k*0.115])), "#50545c");
  for (const s of [-1,1]) m.use("white", -2).tube([[E[0]-0.33,0.7025,MID+s*0.075],[E[0]+0.02,0.7165,MID+s*0.075],[E[0]+0.135,0.7115,MID+s*0.075]], 0.0016, "#aeb3bb", 4);
  // Bàn đạp phanh và ga
  m.use("white", -2).box(cw-0.32, cw-0.3, 0.4, 0.46, E[2]-0.02, E[2]+0.09, "#3c3f45"); m.box(cw-0.3, cw-0.28, 0.34, 0.47, E[2]+0.15, E[2]+0.2, "#3c3f45");

  buildDoors(m, spec, face);
  // Cột A sáng màu, cột B, C và viền kính
  for (const s of [-1,1]) {
    m.use("white", -2);
    // Kính lái cong nên chân cột A lùi về gần gương hông, không nằm ngang mép trước kính
    const pf = pillarFoot(spec), onA = z => lerp(pf, C.roofF-0.02, (z-B)/(H-B));
    m.tube([[pf+0.02,B-0.02,s*(w-0.065)],[onA(lerp(B,H,0.5)),lerp(B,H,0.53),s*lerp(w-0.075,wi,0.5)],[C.roofF-0.02,H,s*wi]], [0.052,0.045,0.047], BEIGE, 10);
    // Ốp tam giác đen ở góc trước cửa sổ, chỗ bắt gương
    const sail = v => [[pf,B-0.012,s*v],[pf-0.22,B-0.012,s*v],[onA(B+0.17)-0.02,B+0.17,s*(v-0.02)]], a = sail(w-0.1), b = sail(w-0.07);
    m.use("white", -2).tri(...a, "#1a1b1f"); m.tri(...b, "#1a1b1f"); a.forEach((p,i) => { const j = (i+1)%3; m.quad(p, a[j], b[j], b[i], "#1a1b1f"); });
    // Góc nắp che nước ngoài kính lái, từ chân cột A tới mép kính ở giữa xe
    for (let i = 0; i < 8; i++) { const q = t => [lerp(cw-0.02, pf+0.02, t*t), lerp(0, w-0.06, t)], [u0,v0] = q(i/8), [u1,v1] = q((i+1)/8), z = B+0.012;
      m.use("white", 0.1).quad([u0,z,s*v0],[u1,z,s*v1],[cw+0.05,z-0.012,s*v1],[cw+0.05,z-0.012,s*v0], "#141518"); }
    // Cột phẳng bo cạnh: rows [u, z, v, nửa rộng theo chiều dọc xe, nửa dày]
    const post = (rows, col) => m.use("leather", -2).loft(rows.map(([u,z,v,hu,hv]) => [[-1,-0.5],[-0.7,-1],[0.7,-1],[1,-0.5],[1,0.5],[0.7,1],[-0.7,1],[-1,0.5]].map(([a,b]) => [u+a*hu, z, s*(v+b*hv)])), col, true);
    const D = doorCuts(spec), gz = B-0.02;
    post([[D.b,B-0.05,w-0.085,0.062,0.03],[D.b-0.01,B+0.02,w-0.085,0.056,0.028],[D.b-0.05,H-0.02,wi-0.005,0.045,0.026]], "#1d1f23");              // cột B
    post([[D.q,gz,w-0.085,0.05,0.02],[D.q+0.015,lerp(B,H,0.35),lerp(w-0.085,wi,0.35),0.028,0.018],[D.q+0.045,H-0.02,wi,0.022,0.018]], "#17181b");   // thanh chia kính cửa sau
    post([[C.tail-0.02,B-0.02,w-0.1,0.13,0.05],[lerp(C.tail,C.roofR,0.5),lerp(B,H,0.5),lerp(w-0.1,wi,0.5),0.085,0.045],[C.roofR-0.03,H,wi,0.1,0.04]], "#26282d");   // cột C ốp phẳng, sau ô kính tam giác
    m.use("white", -2).tube([[C.roofF-0.04,H-0.036,s*(wi+0.012)],[(C.roofF+C.roofR)/2,H-0.026,s*(wi+0.012)],[C.roofR,H-0.036,s*(wi+0.012)]], 0.012, "#0d0e10", 6);      // gioăng mép trên cửa
    m.tube([[C.tail+0.08,B-0.004,s*(w-0.085)],[D.b,B-0.01,s*(w-0.085)]], 0.014, "#0d0e10", 6);                                                                   // gioăng chân kính sau
    m.use("white", -2).tube([[C.roofF-0.02,H,s*wi],[(C.roofF+C.roofR)/2,H+0.012,s*wi],[C.roofR,H,s*wi]], 0.04, BEIGE, 8);
  }
  m.tube([[C.roofF-0.02,H,-wi],[C.roofF+0.015,H+0.008,0],[C.roofF-0.02,H,wi]], 0.028, BEIGE, 8);
  m.tube([[C.roofR,H,-wi],[C.roofR,H+0.01,0],[C.roofR,H,wi]], 0.04, "#1d1f23", 8);
  m.tube([[C.tail,B+0.01,-w+0.1],[C.tail,B+0.02,w-0.1]], 0.022, "#141518", 6);
  m.use("white", -2).loft([C.roofR, lerp(C.roofR,C.roofF,0.5), C.roofF-0.02].map((u,i) => [-1,-0.6,0,0.6,1].map(k => [u, H+0.012+0.035*(1-k*k)*(i===1?1:0.5), k*wi])), BEIGE);
  for (const s of [-1,1]) m.box(C.roofF-0.07,C.roofF-0.01,H-0.002,H+0.012,s*0.2,s*0.52,"#b5b0a5");  // tấm che nắng
  // Bịt khe dưới mép sau nắp ca-pô (nắp vồng lên ở giữa xe), khỏi nhìn xuyên xuống đường
  { const hw = w-0.09, rim = Array.from({length:13}, (_,i) => i/6-1), at = (k, z) => [cw-0.035, z, k*hw];
    for (let i = 0; i < 12; i++) { const a = rim[i], b = rim[i+1], h = k => B + HOOD_CROWN*(1-k*k) - 0.002; m.use("white", 0.1).quad(at(a,B-0.04), at(b,B-0.04), at(b,h(b)), at(a,h(a)), "#141518"); } }
  // Gạt mưa
  m.use("white", 0.2).tube([[cw+0.07,B+0.0,-0.62],[cw+0.0,B+0.025,-0.02]], 0.009, "#0a0a0b", 6).tube([[cw+0.07,B+0.0,0.04],[cw+0.0,B+0.025,0.62]], 0.009, "#0a0a0b", 6);
  m.use("leather", -2).box(C.tail, C.tail+0.3, B-0.07, B-0.04, -w+0.1, w-0.1, "#26282c");      // kệ sau hàng ghế
  buildSeats(m, spec);}

// Phần chuyển động: vô lăng và cần số, dựng lại mỗi khung hình
function buildControls(m, spec, sw, gear) {
  buildWheelRim(m, spec, sw);
  const top = PLATE, gu = plateCenter(spec);
  // Cần số: bọc da, cổ bạc, núm
  const kn = leverKnob(spec, gear), foot = lerp(gu, kn[0], 0.35), v = MID+0.014;
  m.use("leather", -2).loft([flat(gu,v,0.075,0.04,top+0.004,16), flat(lerp(gu,foot,0.5),v,0.055,0.032,top+0.04,16), flat(foot,v,0.028,0.02,top+0.08,16), flat(lerp(foot,kn[0],0.45),v,0.013,0.012,top+0.115,16)], "#33363c", true);
  m.use("white", 0.8).tube([[lerp(foot,kn[0],0.4),top+0.11,v],[lerp(foot,kn[0],0.85),kn[1]-0.03,v]], [0.012,0.016], "#b4b8c0", 10);
  m.use("leather", -2).loft([flat(kn[0],v,0.02,0.018,kn[1]-0.035,16), flat(kn[0],v,0.034,0.027,kn[1]-0.005,16), flat(kn[0]+0.003,v,0.036,0.029,kn[1]+0.018,16), flat(kn[0]+0.004,v,0.026,0.021,kn[1]+0.032,16), flat(kn[0]+0.004,v,0.001,0.001,kn[1]+0.034,16)], "#4a4e56", true);
  { const q = flat(kn[0]+0.003,v,0.035,0.028,kn[1]+0.012,20); m.use("white", 0.9).tube([...q, q[0], q[1]], 0.003, "#d2d6dc", 5); }
}

// Vòng khép kín hình chữ nhật bo góc; pt(x, y) đưa điểm trong khung ra hệ xe, p càng nhỏ góc càng vuông
const roundRing = (pt, hx, hy, p = 0.4, n = 24) => Array.from({length:n}, (_,i) => { const a = i/n*2*Math.PI, x = Math.cos(a), y = Math.sin(a);
  return pt(Math.sign(x)*Math.pow(Math.abs(x),p)*hx, Math.sign(y)*Math.pow(Math.abs(y),p)*hy); });

// Vị trí dọc xe: b = tim cột B, q = thanh chia kính cửa sau với ô kính tam giác (trùng khe cửa vẽ ở vỏ xe, car.js)
const doorCuts = spec => { const C = cabin(spec); return { b:C.doorB, q:C.doorQ }; };
// Chân cột A theo chiều dọc xe: trước tâm gương hông chừng 0,25 m như sedan thật
const pillarFoot = spec => cabin(spec).mirror[0] + 0.25;
// Hai cửa mỗi bên. Ốp cửa: thân cửa, nẹp bạc, hốc tay mở, tựa tay có cụm nút kính, loa
function buildDoors(m, spec, face) {
  const C = cabin(spec), w = spec.W/2, B = C.belt, E = C.eye, SILVER = "#a9adb5", GLOSS = "#0b0c0f";
  for (const s of [-1,1]) {
    // out: lùi vào thành xe chừng này so với mặt cửa
    const lining = (us, col, out = 0) => m.use("leather", -2).loft(us.map(u => [[u,B+0.005,s*(w-0.06)],[u,B,s*(w-0.11+out)],[u,B-0.06,s*(w-0.14+out)],[u,B-0.22,s*(w-0.12+out)],[u,B-0.42,s*(w-0.115+out)],[u,0.3,s*(w-0.1+out)]]), col);
    const D = doorCuts(spec), b0 = D.b-0.05, b1 = D.b+0.05, q0 = D.q-0.03;
    lining([b1, lerp(b1,E[0]+0.3,0.5), E[0]+0.3, face+0.13, pillarFoot(spec)+0.03], "#43474e");       // cửa trước
    lining([q0, lerp(q0,b0,0.5), b0], "#43474e");                         // cửa sau
    lining([C.tail, q0-0.012], "#33363c");                                // ốp cố định sau cửa sau
    lining([q0-0.15, b1+0.1], "#0d0e10", 0.008);                          // khe cửa và chân cột B
    lining([b0+0.012, b1-0.012], "#25272c", 0.004);
    m.use("white", -2).tube([[D.b,B-0.012,s*(w-0.085)],[pillarFoot(spec),B-0.008,s*(w-0.085)]], 0.014, "#0d0e10", 6);
    // Mặt cửa nghiêng nhẹ: khoảng cách ngang của mặt cửa ở độ cao z
    const skin = z => w - 0.14 + Math.max(0, B-0.06-z)*0.125, on = (z, off) => s*(skin(z) - off);
    const plate = (u, z, hu, hz, off, col, mat, thick = 0.006) => m.use("white", mat).loft([[hu,hz,0],[hu,hz,thick],[hu-0.003,hz-0.003,thick+0.002],[0.001,0.001,thick+0.002]].map(([a,b,d]) => roundRing((x,y) => [u+x, z+y, on(z+y, off+d)], a, b, 0.5)), col, true);
    // Nẹp bạc phẳng chạy dọc cửa, bám sát mặt cửa
    const strip = (u0, z0, u1, z1, hz) => { for (const [a,b] of [[-hz,hz]]) m.use("white", 0.5).quad([u0,z0+a,on(z0+a,0.005)],[u1,z1+a,on(z1+a,0.005)],[u1,z1+b,on(z1+b,0.005)],[u0,z0+b,on(z0+b,0.005)], SILVER); };
    strip(b1+0.02, B-0.092, face-0.05, B-0.078, 0.005);
    strip(q0+0.04, B-0.098, b0-0.03, B-0.094, 0.005);
    // Hốc tay mở cửa: đế đen bóng viền bạc, lẫy bạc gắn bản lề ở đầu trước
    for (const hu of [E[0]+0.44, b0-0.15]) { const hz = B-0.148;
    plate(hu, hz, 0.108, 0.036, 0, SILVER, 0.6); plate(hu, hz, 0.102, 0.03, 0.003, GLOSS, -2);
    m.use("white", 0.9).loft([[0.078,0.012,0.004,0.012],[0.074,0.017,0.008,0.014],[0.03,0.016,0.008,0.02],[-0.03,0.014,0.007,0.026],[-0.07,0.011,0.006,0.028],[-0.078,0.004,0.002,0.028]]
      .map(([du,z,v,off]) => roundRing((x,y) => [hu+du, hz+x, on(hz, off+y)], z, v, 0.6, 14)), "#cfd3d9", true); }
    // Tựa tay bọc da liền thân cửa
    const at = B-0.262, inner = 0.245;
    for (const [a0, a1] of [[b1+0.02, E[0]+0.62], [q0+0.03, b0-0.02]]) {
    m.use("leather", -2).loft([[a0,0.3],[a0+0.03,0.85],[a0+0.12,1],[a1-0.2,1],[a1-0.05,0.75],[a1,0.25]].map(([u,k]) => { const v = o => s*(w - 0.115 - (o-0.115)*k);
      return [[u,at+0.004,v(0.115)],[u,at,v(inner-0.02)],[u,at-0.012,v(inner)],[u,at-0.05,v(inner-0.004)],[u,at-0.085,v(inner-0.05)],[u,at-0.11,v(0.115)]]; }), "#53575f");
    m.use("white", -2).tube([[a0+0.1,at-0.002,s*(w-inner+0.012)],[a1-0.2,at-0.002,s*(w-inner+0.012)]], 0.0014, "#b6bbc3", 4); }    // đường chỉ
    // Cụm nút kính nằm trên mặt tựa tay
    const top = (u, v, hx, hy, z0, z1, col, mat) => m.use("white", mat).loft([[hx,hy,z0],[hx,hy,z1],[hx-0.002,hy-0.002,z1+0.0015],[0.001,0.001,z1+0.0015]].map(([a,b,z]) => roundRing((x,y) => [u+x, at+z, v+y], a, b, 0.4, 20)), col, true);
    const pv = s*(w-0.18), pu = E[0]+0.34, driver = s < 0;
    top(pu, pv, driver ? 0.085 : 0.05, 0.036, 0, 0.004, GLOSS, 0.3);
    for (const [du,dv] of driver ? [[-0.045,-0.014],[-0.045,0.014],[-0.005,-0.014],[-0.005,0.014]] : [[0,0]]) top(pu+du, pv+dv, 0.015, 0.0095, 0.004, 0.01, "#4c5058", -2);
    if (driver) { top(pu+0.048, pv, 0.02, 0.02, 0.004, 0.009, "#3b3e45", -2); top(pu+0.048, pv, 0.009, 0.009, 0.009, 0.014, "#6b7079", -2); }     // núm chỉnh gương
    top(b0-0.2, pv, 0.04, 0.03, 0, 0.004, GLOSS, 0.3); top(b0-0.2, pv, 0.015, 0.0095, 0.004, 0.01, "#4c5058", -2);                    // nút kính cửa sau
    top(E[0]+0.08, pv, 0.055, 0.02, 0, 0.0015, "#0d0e10", -2);                                                                       // hốc kéo cửa
    // Loa
    const su = E[0]+0.62, sz = 0.47, disc = (r, off) => Array.from({length:24}, (_,k) => { const t = k/24*2*Math.PI; return [su+r*Math.cos(t), sz+r*Math.sin(t), s*(w-0.108-off)]; });
    m.use("white", -2).loft([disc(0.085,0), disc(0.085,0.01), disc(0.076,0.012), disc(0.07,0.006), disc(0.001,0.006)], "#24262a", true);
  }
}

// Sàn, hốc bánh sau, hai ghế trước và băng ghế sau
function buildSeats(m, spec) {
  const C = cabin(spec), w = spec.W/2, E = C.eye, FABRIC = "#7d7f79", LEATHER = "#3b3e44", PIPE = "#9a9c97";
  m.use("leather", -2).flat([[C.tail,-w+0.1],[C.cowl-0.25,-w+0.1],[C.cowl-0.25,w-0.1],[C.tail,w-0.1]], 0.303, "#2b2d32");
  // Hốc bánh sau: vòm bọc nỉ trùm kín bánh xe
  for (const s of [-1,1]) {
    const v0 = s*(spec.tr/2 - 0.155), v1 = s*(w-0.09), arch = (r, v) => Array.from({length:15}, (_,k) => { const a = k/14*Math.PI; return [r*Math.cos(a), 0.3 + (r+0.02)*Math.sin(a), v]; });
    m.use("leather", -2).loft([arch(0.37,v1), arch(0.37,v0+s*0.025), arch(0.345,v0), arch(0.001,v0)], "#33363b");
  }
  // Lưng ghế: mỗi tiết diện ngang là một vòng kín, hai bên có gờ ôm. rows: [z, u mặt trước, nửa rộng, gờ, dày]
  const back = (v, rows, pad) => {
    const ring = ([z,u,hw,bol,th]) => [
      ...Array.from({length:13}, (_,k) => { const t = k/6-1; return [u + bol*Math.pow(Math.abs(t),3) - (Math.abs(t) === 1 ? 0.02 : 0), z, v+t*hw]; }),
      ...[1,0.9,0.45,0,-0.45,-0.9,-1].map(t => [u - th*(Math.abs(t) === 1 ? 0.6 : 1), z, v+t*hw*0.99])];
    m.use("leather", -2).loft(rows.map(ring), LEATHER, true);
    // Mặt nỉ ở giữa, viền chỉ sáng
    const face = rows.slice(1,-2).map(([z,u,hw,bol]) => Array.from({length:9}, (_,k) => { const t = (k/4-1)*pad; return [u + bol*Math.pow(Math.abs(t),3) + 0.004, z, v+t*hw]; }));
    m.loft(face, FABRIC);
    for (const k of [0,8]) m.use("white", -2).tube(face.map(r => [r[k][0]+0.001, r[k][1], r[k][2]]), 0.0022, PIPE, 5);
  };
  // Đệm ngồi: mặt trên có gờ hai bên. rows: [u, z mặt trên, nửa rộng]
  const cushion = (v, rows, low, pad) => {
    const line = ([u,z,hw]) => [[u,low,v-hw],[u,z-0.03,v-hw],...[-0.96,-0.8,-0.6,-0.3,0,0.3,0.6,0.8,0.96].map(t => [u, z + 0.035*Math.pow(Math.abs(t),4), v+t*hw]),[u,z-0.03,v+hw],[u,low,v+hw]];
    const [u1,z1,h1] = rows[rows.length-1];
    m.use("leather", -2).loft([...rows.map(line), line([u1+0.025,z1-0.03,h1]).map(p => [p[0], Math.min(p[1], z1-0.03), p[2]]), line([u1+0.02,low+0.035,h1]).map(p => [p[0], low, p[2]])], LEATHER);
    m.loft(rows.map(([u,z,hw]) => [-1,-0.5,0,0.5,1].map(t => [u, z + 0.035*Math.pow(Math.abs(t*pad),4) + 0.004, v+t*pad*hw])), FABRIC);
    for (const t of [-pad,pad]) m.use("white", -2).tube(rows.map(([u,z,hw]) => [u, z + 0.035*Math.pow(Math.abs(t),4) + 0.005, v+t*hw]), 0.0022, PIPE, 5);
  };
  // Tựa đầu bo tròn, hai chân inox
  const head = (u, z, v, hw, hh) => {
    m.use("leather", -2).loft([[-1,0.3],[-0.92,0.75],[-0.6,0.97],[0,1],[0.6,0.95],[0.92,0.72],[1,0.3]].map(([t,k]) => roundRing((x,y) => [u+y - t*0.012, z+t*hh, v+x], hw*(0.86+0.14*k), 0.052*k, 0.55, 20)), LEATHER, true);
    for (const k of [-1,1]) m.use("white", 0.8).tube([[u-0.012,z-hh-0.07,v+k*hw*0.45],[u-0.004,z-hh+0.02,v+k*hw*0.45]], 0.0055, "#b9bdc4", 6);
  };
  const u = E[0]-0.27;
  for (const v of [E[2],-E[2]]) {
    m.use("white", -2).box(u+0.05, u+0.42, 0.303, 0.42, v-0.19, v+0.19, "#17181b");                     // đế và ray ghế
    cushion(v, [[u-0.02,0.545,0.2],[u+0.1,0.54,0.235],[u+0.3,0.555,0.235],[u+0.42,0.565,0.225]], 0.4, 0.6);
    back(v, [[0.5,u+0.03,0.19,0.03,0.09],[0.56,u+0.03,0.215,0.06,0.12],[0.7,u+0.005,0.235,0.075,0.13],[0.85,u-0.025,0.235,0.07,0.12],[0.96,u-0.05,0.21,0.045,0.105],[1.03,u-0.066,0.165,0.02,0.085],[1.055,u-0.085,0.12,0,0.045],[1.06,u-0.1,0.02,0,0.01]], 0.6);
    head(u-0.1, 1.165, v, 0.125, 0.075);
  }
  // Băng ghế sau nằm trước trục sau, hai đầu sát hốc bánh
  const bw = spec.tr/2 - 0.15;
  cushion(0, [[0.06,0.5,bw],[0.25,0.505,bw],[0.45,0.53,bw],[0.5,0.53,bw]], 0.303, 0.9);
  back(0, [[0.46,0.09,bw,0.01,0.1],[0.52,0.09,bw,0.015,0.13],[0.7,0.045,bw,0.02,0.13],[0.86,0.005,bw,0.015,0.12],[0.92,-0.012,bw*0.98,0.005,0.1],[0.945,-0.03,bw*0.95,0,0.06],[0.95,-0.05,bw*0.9,0,0.01]], 0.92);
  for (const v of [-0.2,0.2]) m.use("white", -2).tube([[0.1,0.53,v],[0.052,0.7,v],[0.012,0.86,v],[-0.004,0.92,v]], 0.0022, "#55575a", 5);        // đường chia chỗ ngồi
  for (const v of [-0.38,0.38]) head(-0.06, 1.0, v, 0.12, 0.05);
}

// Vô lăng ba chấu, đáy phẳng
function buildWheelRim(m, spec, sw) {
  const cen = wheelCenter(spec), U = [Math.sin(TILT), Math.cos(TILT), 0], F = [Math.cos(TILT), -Math.sin(TILT), 0], c = Math.cos(sw*D2R), s = Math.sin(sw*D2R);
  // (x, y) trên mặt vô lăng khi thẳng lái; d: chiều sâu về phía trước
  const at = (x, y, d = 0) => { const X = x*c + y*s, Y = y*c - x*s; return [cen[0] + F[0]*d + U[0]*Y, cen[1] + F[1]*d + U[1]*Y, cen[2] + X]; };
  // Vành: đường tròn cắt phẳng ở đáy, làm mượt hai góc. Mỗi tiết diện dựng theo pháp tuyến trong mặt vô lăng
  // nên vành tròn đều, không bị xoắn thắt eo như ống thường ở chỗ vành chạy thẳng đứng
  const N = 72;
  let line = Array.from({length:N}, (_,i) => { const a = i/N*2*Math.PI, q = Math.cos(a) < 0 ? Math.min(RIM, 0.158/-Math.cos(a)) : RIM; return [q*Math.sin(a), q*Math.cos(a)]; });
  for (let k = 0; k < 3; k++) line = line.map((p,i) => { const a = line[(i+N-1)%N], b = line[(i+1)%N]; return [(a[0]+2*p[0]+b[0])/4, (a[1]+2*p[1]+b[1])/4]; });
  const rim = (from, to, r, col) => m.loft(Array.from({length:to-from+1}, (_,k) => {
    const i = (from+k+N)%N, p = line[i], a = line[(i+N-1)%N], b = line[(i+1)%N], l = Math.hypot(b[0]-a[0], b[1]-a[1]), n = [-(b[1]-a[1])/l, (b[0]-a[0])/l];
    return Array.from({length:12}, (_,j) => { const t = j/12*2*Math.PI, q = r*Math.cos(t); return at(p[0]+n[0]*q, p[1]+n[1]*q, r*Math.sin(t)); });
  }), col, true);
  m.use("leather", -2); rim(0, N, 0.0175, "#3b3e45");
  m.use("white", -2); rim(-1, 1, 0.0185, "#d33a27");                    // vạch đánh dấu đỉnh vô lăng, giúp đếm vòng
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

export { centerScreen, GEARS, RIM, wheelCenter, wheelPoint, leverKnob, buildCabin, buildControls };
