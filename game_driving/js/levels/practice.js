import { box2 } from "../core/geometry.js";
import { bayLines, dims, makeLevel } from "../core/level.js";
import { D2R, PARKED, advance, rect } from "../core/vehicle.js";

/* ----- Các bài tập riêng lẻ ----- */
const OUT = "Xe đã ra khỏi ô an toàn";            // done: câu báo khi đạt, thay cho "Xe đã vào đúng vị trí"
// Hình 13 QCVN 15:2026: ngách cụt, xe chạy vào từ bên phải bản vẽ, ô đỗ nằm bên TRÁI xe
function level1(car) {
  const D = dims(car), top = 1.2, end = 1.2, bx = end + D.Ed + D.Rd/2, y1 = top + D.Ed, w = Math.ceil(bx + D.Rd/2 + D.Ed + 3);
  return makeLevel({
    w, h:Math.ceil(y1 + D.Ld + 1),
    region:{ polys:[box2(end, top, w+1, y1), box2(bx - D.Rd/2, y1 - 0.01, bx + D.Rd/2, y1 + D.Ld)] },
    start:{ cx:w - car.L/2 - 0.4, cy:top + D.Ed/2, a:180 },
    target:{ x:bx, y:y1 + D.Ld/2, a:-90, len:D.Ld, wid:D.Rd, tol:10 },
    info:`Ô đỗ ${D.Ld.toFixed(2)} × ${D.Rd.toFixed(2)} m, ngách rộng ${D.Ed.toFixed(2)} m, mỗi bên ô dài ${D.Ed.toFixed(2)} m.`,
    hint:"Áp sát mép bên phải, đi thẳng qua ô đến khi đuôi xe qua ô khoảng nửa mét đến một mét, đánh hết lái <b>phải</b> và tiến cho đầu xe chếch ra. Dừng, đánh hết lái <b>trái</b> rồi lùi; thân song song với ô thì trả lái.",
  });
}
function level2(car) {
  const D = dims(car), top = 2, road = 7, y1 = top + road, cx = 12;
  return makeLevel({ w:22, h:Math.ceil(y1 + D.Rg + 1.5),
    region:{ polys:[box2(-1, top, 23, y1), box2(cx - D.Lg/2, y1 - 0.01, cx + D.Lg/2, y1 + D.Rg)] },
    start:{ cx:car.L/2 + 0.6, cy:y1 - car.W/2 - 0.8, a:0 },
    target:{ x:cx, y:y1 + D.Rg/2, a:0, len:D.Lg, wid:D.Rg, tol:10 },
    info:`Ô đỗ ${D.Lg.toFixed(2)} × ${D.Rg.toFixed(2)} m bên phải làn đường. Bề rộng đường 7 m là tôi chọn.`,
    hint:"Tiến lên qua ô, thân xe cách mép ô 0,4–0,6 m, đuôi xe ngang cuối ô. Lùi đánh hết lái <b>phải</b> đến khi xe chếch khoảng 35–40°, trả thẳng lùi tiếp, rồi đánh hết lái <b>trái</b>." });
}
// Bài 3: dãy tám ô vuông góc, ba ô trống. Chọn chỗ xuất phát (hai đầu đường hoặc trong ô trống) và ô để ghép vào
const FREE3 = { o1:0, o5:4, o8:7 };                 // ô trống: thứ tự ô tính từ trái, bắt đầu từ 0
// from: những chỗ xuất phát chọn được đích này
const GOALS3 = [
  { value:"o5", label:"Lùi vào ô A-05 (ở giữa)", from:["trai","phai"] },
  { value:"o1", label:"Lùi vào ô A-01 (bên trái)", from:["trai","phai"] },
  { value:"o8", label:"Lùi vào ô A-08 (bên phải)", from:["trai","phai"] },
  { value:"dau5", label:"Đi đầu vào ô A-05 (ở giữa)", from:["trai","phai"] },
  { value:"retrai", label:"Đi ra, rẽ trái", from:["o1","o5","o8"] },
  { value:"rephai", label:"Đi ra, rẽ phải", from:["o1","o5","o8"] },
  { value:"ratrai", label:"Lùi ra bên trái", from:["dau5"] },
  { value:"raphai", label:"Lùi ra bên phải", from:["dau5"] },
];
const STARTS3 = [
  { value:"trai", label:"Đi từ trái sang" },
  { value:"phai", label:"Đi từ phải sang" },
  { value:"o1", label:"Từ ô A-01 (trái) đi ra" },
  { value:"o5", label:"Từ ô A-05 (giữa) đi ra" },
  { value:"o8", label:"Từ ô A-08 (phải) đi ra" },
  { value:"dau5", label:"Đậu đầu vào ô A-05, lùi ra" },
];
const size3 = car => { const D = dims(car), top = 0.3 + D.Ed + 0.2, end = 7.9; return { D, top, end, w:2*end + 7*D.Rd, X:i => end + i*D.Rd, cy:top + D.Ld/2 }; };      // end: chừa đủ chỗ quay ở hai đầu dãy
// Dãy ô, xe đỗ, lề đối diện: giống nhau ở mọi tình huống. used: ô đang dùng, khỏi ghi số
function row3(car, used) {
  const { D, top, w, X, cy } = size3(car), lines = [], cars = [], labels = [];
  for (let i = 0; i < 8; i++) {
    lines.push(...bayLines(X(i), cy, -90, D.Ld, D.Rd));
    if (!Object.values(FREE3).includes(i)) cars.push({ cx:X(i), cy:cy + 0.15, a:-90 });
    else if (!used.includes(X(i))) labels.push({ x:X(i), y:cy, text:"A-0" + (i+1) });
  }
  return { w, h:Math.ceil(top + D.Ld + 0.6), lines, cars, labels, curbs:[rect(w/2, top - D.Ed - 0.2, 0, w + 2, 0.4)],
    info:`Ô ${D.Ld.toFixed(2)} × ${D.Rd.toFixed(2)} m, đường rộng ${D.Ed.toFixed(2)} m (bằng kích thước bài ghép dọc). Tám ô, ba ô trống.` };
}
/* Đậu đầu vào trong. Lùi ra: thẳng, hết lái về phía đuôi muốn sang, nhích lên với lái ngược lại, lùi tiếp cho song song.
   Đi đầu vào là đúng đường đó chạy ngược lại. side = 1: đuôi sang trái bản đồ (đầu xe cuối cùng quay sang phải), -1: đối xứng */
const NOSE3 = { out:3.4, first:1.7, back:1.25 };
function noseIn3(car, from, to) {
  const { D, w, X, cy } = size3(car), x = X(FREE3.o5), off = car.L/2 - car.ro, N = NOSE3, last = +(car.Rmin*Math.PI/2 - N.first - N.back).toFixed(2), leave = from === "dau5";
  const side = leave ? (to === "ratrai" ? 1 : -1) : from === "trai" ? 1 : -1, park = { cx:x, cy:cy - 0.1, a:90 };
  const outWay = [[-1,0,N.out], [-1,side,N.first], [1,-side,N.back], [-1,side,last]];
  const p = outWay.reduce((q, [d, s, l]) => advance(car, q, s*car.dmax, d*l), { x, y:park.cy - off, h:Math.PI/2 }), a = side > 0 ? 0 : 180;     // chỗ xe đứng khi đã lùi ra xong
  const x0 = side > 0 ? 0.6 + car.L/2 : w - 0.6 - car.L/2, run = +Math.abs(p.x - (x0 - side*off)).toFixed(2), n = v => v.toFixed(1).replace(".", ",");
  // near: bên đánh lái về phía ô; map: bên trên bản đồ mà đuôi xe sang
  const [near, far, map] = side > 0 ? ["phải", "trái", "trái"] : ["trái", "phải", "phải"];
  const steps = leave ? [
    `Lùi <b>thẳng</b> chừng ${n(N.out)} m, tới khi mũi hai xe bên cạnh ngang bánh trước xe mình. Đánh lái sớm hơn thì đầu xe quẹt xe bên cạnh.`,
    `Đánh hết lái <b>${near}</b>, lùi chừng ${n(N.first)} m cho xe chếch khoảng 25°. Đuôi xe còn cách lề đối diện chừng nửa mét: dừng.`,
    `Đánh hết lái <b>${far}</b>, tiến chừng ${n(N.back)} m cho xe chếch khoảng 45°, góc trước ${near} cách xe bên cạnh chừng nửa mét.`,
    `Đánh hết lái <b>${near}</b>, lùi chừng ${n(last)} m tới khi xe song song với dãy ô, trả thẳng lái.`,
  ] : [
    `Chạy sát lề đối diện dãy ô, sườn ${far} cách lề chừng 0,8 m. Dừng khi <b>đầu xe ngang vạch xa của ô đích</b>.`,
    `Đánh hết lái <b>${near}</b>, tiến chừng ${n(last)} m cho xe chếch khoảng 45°. Góc trước còn cách xe đỗ phía sau ô đích chừng nửa mét: dừng.`,
    `Đánh hết lái <b>${far}</b>, lùi chừng ${n(N.back)} m cho xe chếch hơn 60°, đuôi còn cách lề chừng nửa mét.`,
    `Đánh hết lái <b>${near}</b>, tiến chừng ${n(N.first)} m tới khi xe vuông góc với ô, trả thẳng lái. Lúc này mũi hai xe bên cạnh ngang bánh trước xe mình.`,
    `Tiến thẳng chừng ${n(N.out)} m vào hết ô. Hai bên hẹp, thấy lệch thì chỉnh lái ngay.`,
  ];
  return makeLevel({ from:from + to, done:leave && OUT, ...row3(car, [x]), touch:bayLines(x, cy, -90, D.Ld, D.Rd),
    start:leave ? park : { cx:x0, cy:p.y, a },
    target:leave ? road3(car, p.x + side*off, a, 8) : { x, y:cy, a:90, len:D.Ld, wid:D.Rd, tol:8 },
    way:leave ? outWay : [[1,0,run], ...outWay.slice(1).reverse().map(([d, s, l]) => [-d, s, l]), [1,0,N.out]],
    hint:(leave ? `Xe đậu đầu vào trong, lùi ra cho đuôi xe sang <b>${map}</b> bản đồ. Đường hẹp nên phải nhích lên một lần.<br>` : `Ô đích nằm bên <b>${near}</b>. Đi đầu vào khó hơn lùi vào vì đầu xe văng rộng: phải lùi lại một lần.<br>`) + steps.map((t, i) => `${i+1}. ${t}`).join("<br>") });
}
// Đích khi tập ra khỏi ô: ra hẳn mặt đường, xe tương đối dọc đường là xong; khung rộng hết lòng đường
const road3 = (car, x, a, len) => { const { D, top } = size3(car); return { x, y:top - D.Ed/2, a, len, wid:D.Ed - 0.1, tol:20 }; };
function level3(car, from = "trai", to = "o5") {
  if (!GOALS3.find(g => g.value === to)?.from.includes(from)) to = GOALS3.find(g => g.from.includes(from)).value;
  if (to === "dau5" || from === "dau5") return noseIn3(car, from, to);
  const { D, top, w, X, cy } = size3(car), lane = top - 3, off = car.L/2 - car.ro, r = v => +v.toFixed(2), n = v => v.toFixed(1).replace(".", ",");      // lane: tim xe khi chạy dọc đường
  const deep = cy + 0.1, arc = car.Rmin*Math.PI/2, out = deep + off - car.Rmin - lane;              // deep: tâm xe khi đậu trong ô; out: quãng thẳng giữa ô và cung quay
  const leave = from in FREE3, bay = X(FREE3[leave ? from : to]), side = from === "trai" || to === "rephai" ? 1 : -1;      // side = 1: đầu xe quay sang phải bản đồ
  const [near, far] = side > 0 ? ["phải", "trái"] : ["trái", "phải"], list = steps => steps.map((t, i) => `${i+1}. ${t}`).join("<br>");
  const base = { from:from + to, ...row3(car, [bay]), touch:bayLines(bay, cy, -90, D.Ld, D.Rd) };
  if (leave) return makeLevel({ ...base, done:OUT,
    start:{ cx:bay, cy:deep, a:-90 }, target:road3(car, bay + side*4.4, side > 0 ? 0 : 180, 6.6), way:[[1,0,r(out)], [1,side,r(arc)]],
    hint:`Ra khỏi ô, rẽ <b>${near}</b>, không quẹt xe bên cạnh là xong bài.<br>` + list([
      `Đi <b>thẳng</b> ra chừng ${n(out)} m, tới khi mũi xe bên cạnh ngang bánh sau xe mình. Đánh lái sớm hơn thì sườn ${near} quẹt xe bên cạnh.`,
      `Đánh hết lái <b>${near}</b>, tiến chừng ${n(arc)} m tới khi xe song song với dãy ô. Gương ${near} canh sườn xe, góc trước <b>${far}</b> canh lề đối diện.`,
      `Cả xe nằm trong khung xanh lá thì dừng lại.`]) });
  const pass = bay + side*car.Rmin, x0 = side > 0 ? 0.6 + car.L/2 : w - 0.6 - car.L/2, run = r(Math.abs(pass - (x0 - side*off)));       // pass: tâm cầu sau lúc dừng để bắt đầu lùi
  // Lúc bắt đầu lùi, mắt người lái cách tim ô đích Rmin + 0,96 m, vừa bằng hai bước ô
  const next = FREE3[to] + 2*side, stop = next >= 0 && next < 8 ? `<b>vai ngang giữa ô thứ hai</b> sau ô đích (đuôi xe qua khỏi ô chừng 1,5 m)` : `<b>đuôi xe qua khỏi vạch cuối dãy</b> chừng 1,5 m`;
  return makeLevel({ ...base,
    start:{ cx:x0, cy:lane, a:side > 0 ? 0 : 180 }, target:{ x:bay, y:cy, a:-90, len:D.Ld, wid:D.Rd, tol:8 }, way:[[1,0,run], [-1,side,r(arc)], [-1,0,r(out)]],
    hint:`Ô đích nằm bên <b>${near}</b>, lùi vào để đầu xe quay ra.<br>` + list([
      `Chạy thẳng giữa đường, sườn ${near} cách miệng dãy ô chừng ${n(3 - car.W/2)} m. Đi qua ô đích, dừng khi ${stop}.`,
      `Đánh hết lái <b>${near}</b>, lùi chừng ${n(arc)} m tới khi xe vuông góc với ô. Gương ${near} canh sườn xe với mũi xe bên cạnh, góc trước <b>${far}</b> canh lề đối diện.`,
      `Trả thẳng lái, lùi chừng ${n(out)} m cho xe nằm gọn trong ô.`]) });
}
function level4(car) {
  const D = dims(car), a = -60, len = D.Ld, wid = D.Rd, pitch = wid / Math.sin(60*D2R), tx = 10.5, cy = 9.6;
  const lines = [], cars = [];
  for (let i = -3; i <= 3; i++) {
    lines.push(...bayLines(tx + i*pitch, cy, a, len, wid));
    if (i === -1 || i === 1) cars.push({ cx:tx + i*pitch, cy, a });
  }
  return makeLevel({ lines, cars, h:14,
    start:{ cx:4, cy:4.0, a:0 }, target:{ x:tx, y:cy, a, len, wid, tol:8 }, touch:bayLines(tx, cy, a, len, wid),
    info:`Không thuộc sa hình sát hạch. Ô ${len.toFixed(2)} × ${wid.toFixed(2)} m.`,
    hint:"Tiến qua ô đích một đoạn, sau đó lùi và đánh lái <b>phải</b>. Trả lái khi thân xe thẳng hàng với vạch chéo." });
}
/* Bài 5 dựng theo ảnh chụp: dãy ô vuông góc nền xanh vạch vàng, hai bên có xe, làn đối diện có xe đứng.
   Số đo và cách suy ra từ ảnh: doc/tinh-toan.md mục 10. Đáp án và các mốc nhìn: node tools/tam-nhin.mjs 5 */
const NARROW = { pitch:3.0, line:0.15, depth:5.2, free:3.05, lane:2.6, wall:0.25, nose:0.2 };
const STARTS5 = [
  { value:"ra", label:"Từ trong ô đi ra" },
  { value:"phai", label:"Đi từ phải vào ô" },
  { value:"trai", label:"Đi từ trái vào ô" },
];
function level5(car, from = "ra") {
  const N = NARROW, bx = 21, gle = PARKED.gle, ec = PARKED.eclass, mi = PARKED.miniev;
  const mouth = N.wall + gle.W + N.free, end = mouth + N.depth, yellow = "#ffe21f", w = from === "phai" ? 37 : 31, h = Math.ceil(end + 0.4);
  const side = mouth - N.free;                                        // sườn xe đối diện
  const at = (i, spec, off) => ({ cx:bx + i*N.pitch + off, cy:mouth + N.nose + spec.L/2, a:-90, spec });
  const edges = [-6,-5,-4,-3,-2,-1,0,1,2,3].map(i => bx + (i-0.5)*N.pitch), dash = [];
  for (let x = 0.3; x < w; x += 1.1) dash.push([[x, mouth-N.lane], [Math.min(w, x+0.65), mouth-N.lane], N.line]);
  const arrow = (x, y, s) => [{ pts:[[x,y-0.14],[x+s*2,y-0.14],[x+s*2,y+0.14],[x,y+0.14]], c:yellow }, { pts:[[x+s*2,y-0.38],[x+s*2.8,y],[x+s*2,y+0.38]], c:yellow }];
  const bay = { x:bx, y:mouth + N.depth/2, a:-90, len:N.depth, wid:N.pitch - N.line, tol:6 };
  // Làn sát dãy ô chạy sang phải, làn bên kia chạy sang trái: xe vào từ phía nào thì đi đúng làn phía đó
  const S = {
    ra:{ start:{ cx:bx, cy:mouth + N.nose + car.L/2, a:-90 }, target:{ x:6, y:(mouth - N.lane)/2, a:180, len:6.6, wid:mouth - N.lane, tol:10 },
      hint:"Lối đi hẹp nên không ra được một lần, phải lùi thêm một lần.<br>1. Đi <b>thẳng</b> chừng 1,7 m, tới khi hai gương ngang mũi xe hai bên. Đánh lái sớm hơn thì sườn trái quẹt xe bên trái.<br>2. Đánh hết lái <b>trái</b>, tiến chừng 1,5 m cho xe chếch hơn 20°. Góc trước <b>phải</b> cách xe đối diện chừng 0,15 m: dừng.<br>3. Đánh hết lái <b>phải</b>, lùi chừng 0,45 m.<br>4. Đánh hết lái <b>trái</b>, tiến chừng 2,5 m. Gương trái canh sườn xe với mũi xe bên trái, góc trước phải canh SUV.<br>5. Trả thẳng lái, chạy chếch sang làn bên kia, rồi đánh trái cho xe thẳng và dừng trong ô xanh lá." },
    phai:{ start:{ cx:33.5, cy:(mouth - N.lane)/2, a:180 }, target:bay, hint:"Hai xe đứng chắn làn bên này nên phải lách sang làn sát dãy ô, rồi <b>lùi</b> vào, đầu quay ra.<br>1. Vòng trái qua hai xe đứng, chạy song song và sát miệng dãy ô (cách chừng 0,2 m).<br>2. Đi qua ô trống, tới khi vai trái ngang vạch giữa ô xe đen và ô xe mini thì dừng.<br>3. Đánh hết lái <b>trái</b>, lùi chừng 4,5 m. Gương trái canh mũi xe đen bên trong cua, camera hoặc gương phải canh xe đen bên kia.<br>4. Trả thẳng, lùi thêm chừng 0,8 m. Đánh hết lái <b>phải</b>, nhích lên chừng 1,3 m cho xe vuông góc với ô, đầu xe cách xe đối diện 0,25 m.<br>5. Trả thẳng lái, lùi vào hết ô." },
    trai:{ start:{ cx:6, cy:mouth - N.lane/2, a:0 }, target:bay, hint:"Đi đúng làn sát dãy ô, qua ô trống rồi <b>lùi</b> vào, đầu quay ra.<br>1. Chạy song song và sát miệng dãy ô (cách chừng 0,2 m).<br>2. Đi qua ô trống, tới khi vai phải còn cách vạch giữa ô xe đen và ô SUV cam chừng nửa mét thì dừng.<br>3. Đánh hết lái <b>phải</b>, lùi chừng 4 m. Gương phải canh mũi xe đen bên trong cua, góc trước trái canh xe đối diện.<br>4. Đánh hết lái <b>trái</b>, nhích lên chừng 0,5 m để đuôi xe tách khỏi xe đen bên trái.<br>5. Đánh hết lái <b>phải</b>, lùi chừng 1,6 m tới khi thân xe song song với vạch, trả thẳng lái và lùi hết ô." },
  }[from];
  return makeLevel({ w, h, from, done:from === "ra" && OUT, lineColor:yellow,
    lines:[...edges.map(x => [[x, mouth], [x, end], N.line]), [[edges[0], mouth], [edges[9], mouth], N.line], [[edges[0], end], [edges[9], end], N.line], ...dash],
    decals:[{ pts:[[edges[0],mouth],[edges[9],mouth],[edges[9],end],[edges[0],end]], c:"#3f8fd6" }, ...arrow(29.8, side-gle.W/2, -1), ...arrow(25.2, mouth-N.lane/2, 1)],
    cars:[{ ...at(-1, ec, 0.2), color:"#1b1d21" }, { ...at(1, ec, -0.3), color:"#1b1d21" }, { ...at(2, gle, 0), color:"#d9541e" }, { ...at(-2, PARKED.miniev, 0), color:"#8fae93", roof:"#eef0f2" },
      { cx:bx-1.75, cy:side - gle.W/2, a:180, spec:gle, color:"#eef0f2" }, { cx:bx+2.4, cy:side - 0.1 - mi.W/2, a:180, spec:mi, color:"#a9c4ac", roof:"#eef0f2" }],
    start:S.start, target:S.target,
    parkIn:from !== "ra" && { x:bx, y:mouth + N.nose + car.wb + car.fo, h:-90*D2R },      // tư thế đỗ gọn trong ô, cho tools/tam-nhin.mjs
    exit:from === "ra" && { side:N.pitch - 0.2 - ec.W/2, nose:N.nose, free:N.free },       // để tính xem có ra được một lần không
    info:`Ô ${(N.pitch-N.line).toFixed(2)} × ${N.depth.toFixed(2)} m, khoảng trống tới xe đối diện ${N.free.toFixed(2)} m. Xe hai bên dài ${ec.L} m, rộng ${ec.W} m; SUV đối diện dài ${gle.L} m, rộng ${gle.W} m.`,
    hint:S.hint });
}

/* Bài 6 dựng theo ảnh chụp: ghép ngang giữa hai xe trắng sát vạch phải, bên kia vạch vàng có xe đỗ và xe máy.
   Lối đi và ô được nới rộng hơn ảnh để đường ghép tốt nhất luôn cách mọi vật từ 0,5 m: doc/tinh-toan.md mục 10.5 */
const KERBSIDE = { left:2.35, free:4.2, slot:7.0, edge:0.2, lane:0.8, keep:0.5, bays:2.5 };
const STARTS6 = [
  { value:"trai", label:"Đi từ trái vào ô" },
  { value:"phai", label:"Đi từ phải vào ô" },
  { value:"ra", label:"Từ trong ô đi ra" },
];
function level6(car, from = "trai") {
  const N = KERBSIDE, ec = PARKED.eclass, gle = PARKED.gle, sc = PARKED.scooter, front = 17.6, back = front - N.slot, w = 26.5;
  const near = N.left + N.free, line = near + ec.W + N.edge, cy = near + ec.W/2, h = line + 0.3 + N.bays, yl = N.left + N.lane, mid = (yl + line)/2;      // near: sườn trái hai xe trắng
  const dash = []; for (let x = 0.4; x < w; x += 3.4) dash.push({ pts:rect(Math.min(x + 0.85, w - 0.86), yl, 0, 1.7, 0.2), c:"#f2c81e" });
  const arrow = x => [{ pts:rect(x - 2.2, mid, 0, 2.2, 0.4), c:"#e9ebe6" }, { pts:[[x-1.2,mid-0.8],[x,mid],[x-1.2,mid+0.8]], c:"#e9ebe6" }];
  const white = [[[0, line], [w, line], 0.15], [[0, line+0.3], [w, line+0.3], 0.1]]; for (let x = 0.6; x < w; x += 2.5) white.push([[x, line+0.3], [x, h], 0.1]);
  const run = near - 0.9 - car.W/2, slot = a => ({ x:(front + back)/2, y:cy, a, len:N.slot, wid:2.2, tol:6 });      // run: tim xe khi chạy dọc hàng xe trắng, sườn cách 0,9 m
  // way: đường lái chuẩn [chiều, lái, mét], tools/tam-nhin.mjs đo lại từng chặng
  const S = {
    trai:{ start:{ cx:0.6 + car.L/2, cy:run, a:0 }, target:slot(0), way:[[1,0,16.7], [-1,1,2.3], [-1,0,2.2], [-1,-1,2.3]],
      hint:"Lái đúng các mốc dưới đây thì xe luôn cách mọi vật hơn 0,5 m.<br>1. Chạy thẳng, sườn phải cách hai xe trắng chừng 0,9 m. Đi qua ô trống, dừng khi <b>đuôi xe ngang đuôi xe trắng phía trước</b> (gương phải thấy góc đuôi xe đó ở mép ngoài, giữa gương).<br>2. Đánh hết lái <b>phải</b>, lùi chừng 2,3 m tới khi xe chếch khoảng 35°. Để ý góc trước <b>trái</b>, chỗ này gần xe đen nhất.<br>3. Trả thẳng lái, lùi chừng 2,2 m, tới khi gương trái thấy cả hai góc đầu xe trắng phía sau.<br>4. Đánh hết lái <b>trái</b>, lùi chừng 2,3 m tới khi xe song song với vạch, trả thẳng lái. Đuôi còn cách xe sau chừng 0,6 m.<br>Bánh xe đè vạch trắng bên phải bị trừ 5 điểm." },
    phai:{ start:{ cx:w - 0.6 - car.L/2, cy:run, a:180 }, target:slot(180), way:[[1,0,15], [-1,-1,2.3], [-1,0,2.2], [-1,1,2.3]], hint:"Vào từ phía ngược lại nên ô nằm bên <b>trái</b>, tay lái ngược với khi đi từ trái. Lái đúng các mốc dưới đây thì xe luôn cách mọi vật hơn 0,5 m.<br>1. Chạy thẳng, sườn trái cách hai xe trắng chừng 0,9 m. Đi qua ô trống, dừng khi <b>đuôi xe ngang đầu xe trắng thứ hai</b> (gương trái thấy góc đầu xe đó ở nửa ngoài, giữa gương).<br>2. Đánh hết lái <b>trái</b>, lùi chừng 2,3 m tới khi xe chếch khoảng 35°. Để ý góc trước <b>phải</b>, chỗ này gần xe kem nhất.<br>3. Trả thẳng lái, lùi chừng 2,2 m, tới khi gương phải thấy cả hai góc đuôi xe trắng phía sau.<br>4. Đánh hết lái <b>phải</b>, lùi chừng 2,3 m tới khi xe song song với vạch, trả thẳng lái. Đuôi còn cách xe sau chừng 0,6 m.<br>Bánh xe đè vạch trắng cạnh ô bị trừ 5 điểm." },
    ra:{ start:{ cx:(front + back)/2, cy, a:0 }, target:{ x:22.4, y:run - 0.05, a:0, len:6.6, wid:2.6, tol:8 }, way:[[-1,0,0.65], [1,-1,2.3], [1,0,2.2], [1,1,2.2], [1,0,2.9]], hint:"Lái đúng các mốc dưới đây thì xe luôn cách mọi vật hơn 0,5 m.<br>1. Lùi <b>thẳng</b> chừng 0,65 m để lấy chỗ, đuôi còn cách xe sau chừng 0,6 m.<br>2. Đánh hết lái <b>trái</b>, tiến chừng 2,3 m tới khi xe chếch khoảng 35°. Góc trước <b>phải</b> phải qua khỏi đuôi xe trắng phía trước.<br>3. Trả thẳng lái, tiến chừng 2,2 m, góc trước trái còn cách xe đen chừng 0,6 m thì dừng.<br>4. Đánh hết lái <b>phải</b>, tiến chừng 2,2 m tới khi xe gần song song với vạch.<br>5. Trả thẳng lái, chạy vào ô xanh lá.<br>Bánh xe đè vạch trắng cạnh ô bị trừ 5 điểm." },
  }[from];
  return makeLevel({ w, h, from, done:from === "ra" && OUT, keep:N.keep, lines:white, touch:[[[0, line], [w, line]]],
    decals:[{ pts:[[0,line+0.3],[w,line+0.3],[w,h],[0,h]], c:"#2f7d5a" }, ...dash, ...arrow(back + 2.1), ...arrow(front + 3)],
    cars:[{ cx:front + ec.L/2, cy, a:0, spec:ec, color:"#eef0f2" }, { cx:back - ec.L/2, cy, a:0, spec:ec, color:"#eef0f2" },
      { cx:front + 4.51, cy:N.left - ec.W/2, a:180, spec:ec, color:"#1b1d21" }, { cx:front - 0.83, cy:N.left - ec.W/2, a:180, spec:ec, color:"#1b1d21" },
      { cx:front - 4, cy:N.left - 0.35 - sc.L/2, a:-90, spec:sc, color:"#eef0f2" }, { cx:front - 7.1, cy:N.left - 0.15 - gle.W/2, a:180, spec:gle, color:"#e8dfc4" }],
    start:S.start, target:S.target, way:S.way,
    info:`Khoảng trống giữa hai xe trắng ${N.slot.toFixed(1)} m, lối đi giữa hai hàng xe ${N.free.toFixed(1)} m. Hai xe trắng dài ${ec.L} m, rộng ${ec.W} m.`,
    hint:S.hint });
}

export { level1, level2, level3, level4, level5, level6, STARTS3, GOALS3, STARTS5, STARTS6 };
