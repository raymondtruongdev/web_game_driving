import { box2 } from "../core/geometry.js";
import { bayLines, dims, makeLevel } from "../core/level.js";
import { D2R, PARKED, rect } from "../core/vehicle.js";

/* ----- Các bài tập riêng lẻ ----- */
function perpRow(wid, len, top, occupied) {
  const lines = [], cars = [], labels = [], tx = 11.25;
  for (let i = -4; i <= 3; i++) {
    const cx = tx + i*wid;
    lines.push(...bayLines(cx, top + len/2, -90, len, wid));
    if (i !== 0 && occupied.includes(i)) cars.push({ cx, cy:top + len/2 + 0.15, a:-90 });
    if (i !== 0 && !occupied.includes(i)) labels.push({ x:cx, y:top + len/2, text:"A-0" + (i+5) });
  }
  return { lines, cars, labels, touch:bayLines(tx, top + len/2, -90, len, wid), tx };
}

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
  const D = dims(car), top = 0.3 + D.Ed + 0.2, r = perpRow(D.Rd, D.Ld, top, [-3,-2,-1,1,2]);
  return makeLevel({ ...r, h:Math.ceil(top + D.Ld + 0.6),
    start:{ cx:car.L/2 + 0.4, cy:top - D.Ed/2, a:0 },
    target:{ x:r.tx, y:top + D.Ld/2, a:-90, len:D.Ld, wid:D.Rd, tol:8 },
    cars:[...r.cars], curbs:[rect(10, top - D.Ed - 0.2, 0, 22, 0.4)],
    info:`Ô ${D.Ld.toFixed(2)} × ${D.Rd.toFixed(2)} m, đường rộng ${D.Ed.toFixed(2)} m (bằng kích thước bài ghép dọc), hai bên có xe.`,
    hint:"Như bài 1 nhưng ô nằm bên phải nên đánh lái ngược lại (<b>trái</b> khi tiến, <b>phải</b> khi lùi), và hai bên đã có xe. Canh đuôi xe bằng gương phía trong cua, đồng thời để ý đầu xe phía ngoài." });
}
function level3(car) {
  const D = dims(car), top = 2, road = 7, y1 = top + road, cx = 12;
  return makeLevel({ w:22, h:Math.ceil(y1 + D.Rg + 1.5),
    region:{ polys:[box2(-1, top, 23, y1), box2(cx - D.Lg/2, y1 - 0.01, cx + D.Lg/2, y1 + D.Rg)] },
    start:{ cx:car.L/2 + 0.6, cy:y1 - car.W/2 - 0.8, a:0 },
    target:{ x:cx, y:y1 + D.Rg/2, a:0, len:D.Lg, wid:D.Rg, tol:10 },
    info:`Ô đỗ ${D.Lg.toFixed(2)} × ${D.Rg.toFixed(2)} m bên phải làn đường. Bề rộng đường 7 m là tôi chọn.`,
    hint:"Tiến lên qua ô, thân xe cách mép ô 0,4–0,6 m, đuôi xe ngang cuối ô. Lùi đánh hết lái <b>phải</b> đến khi xe chếch khoảng 35–40°, trả thẳng lùi tiếp, rồi đánh hết lái <b>trái</b>." });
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
function level5(car) {
  const D = dims(car), top = 0.3 + D.Ed + 0.2, r = perpRow(D.Rd, D.Ld, top, [-3,-2,-1,1,2]);
  return makeLevel({ ...r, h:Math.ceil(top + D.Ld + 0.6),
    cars:[...r.cars], curbs:[rect(10, top - D.Ed - 0.2, 0, 22, 0.4)],
    start:{ cx:r.tx, cy:top + D.Ld/2, a:-90 },
    target:{ x:16.3, y:top - D.Ed/2, a:0, len:6.6, wid:D.Ed - 0.4, tol:12 }, touch:[], labels:[],
    info:`Không thuộc sa hình sát hạch. Ô rộng ${D.Rd.toFixed(2)} m, đường rộng ${D.Ed.toFixed(2)} m.`,
    hint:"Đi thẳng ra đến khi gương qua khỏi đầu xe bên cạnh rồi mới đánh lái <b>phải</b>." });
}

/* Bài 6 dựng theo ảnh chụp: dãy ô vuông góc nền xanh vạch vàng, hai bên có xe, làn đối diện có xe đứng.
   Số đo và cách suy ra từ ảnh: doc/tinh-toan.md mục 10. Đáp án và các mốc nhìn: node tools/tam-nhin.mjs 6 */
const NARROW = { pitch:3.0, line:0.15, depth:5.2, free:3.05, lane:2.6, wall:0.25, nose:0.2 };
function level6(car) {
  const N = NARROW, bx = 21, gle = PARKED.gle, ec = PARKED.eclass, mi = PARKED.miniev;
  const mouth = N.wall + gle.W + N.free, end = mouth + N.depth, yellow = "#ffe21f", w = 31, h = Math.ceil(end + 0.4);
  const side = mouth - N.free;                                        // sườn xe đối diện
  const at = (i, spec, off) => ({ cx:bx + i*N.pitch + off, cy:mouth + N.nose + spec.L/2, a:-90, spec });
  const edges = [-6,-5,-4,-3,-2,-1,0,1,2,3].map(i => bx + (i-0.5)*N.pitch), dash = [];
  for (let x = 0.3; x < w; x += 1.1) dash.push([[x, mouth-N.lane], [Math.min(w, x+0.65), mouth-N.lane], N.line]);
  const arrow = (x, y, s) => [{ pts:[[x,y-0.14],[x+s*2,y-0.14],[x+s*2,y+0.14],[x,y+0.14]], c:yellow }, { pts:[[x+s*2,y-0.38],[x+s*2.8,y],[x+s*2,y+0.38]], c:yellow }];
  return makeLevel({ w, h, lineColor:yellow,
    lines:[...edges.map(x => [[x, mouth], [x, end], N.line]), [[edges[0], mouth], [edges[9], mouth], N.line], [[edges[0], end], [edges[9], end], N.line], ...dash],
    decals:[{ pts:[[edges[0],mouth],[edges[9],mouth],[edges[9],end],[edges[0],end]], c:"#3f8fd6" }, ...arrow(29.8, side-gle.W/2, -1), ...arrow(25.2, mouth-N.lane/2, 1)],
    cars:[{ ...at(-1, ec, 0.2), color:"#1b1d21" }, { ...at(1, ec, -0.3), color:"#1b1d21" }, { ...at(2, gle, 0), color:"#d9541e" }, { ...at(-2, PARKED.miniev, 0), color:"#8fae93", roof:"#eef0f2" },
      { cx:bx-1.75, cy:side - gle.W/2, a:0, spec:gle, color:"#eef0f2" }, { cx:bx+2.4, cy:side - 0.1 - mi.W/2, a:0, spec:mi, color:"#a9c4ac", roof:"#eef0f2" }],
    start:{ cx:bx, cy:mouth + N.nose + car.L/2, a:-90 },
    target:{ x:6, y:(mouth - N.lane)/2, a:180, len:6.6, wid:mouth - N.lane, tol:10 },
    exit:{ side:N.pitch - 0.2 - ec.W/2, nose:N.nose, free:N.free },       // để tính xem có ra được một lần không
    info:`Ô ${(N.pitch-N.line).toFixed(2)} × ${N.depth.toFixed(2)} m, khoảng trống tới xe đối diện ${N.free.toFixed(2)} m. Xe hai bên dài ${ec.L} m, rộng ${ec.W} m; SUV đối diện dài ${gle.L} m, rộng ${gle.W} m.`,
    hint:"Lối đi hẹp nên không ra được một lần, phải lùi thêm một lần.<br>1. Đi <b>thẳng</b> chừng 1,5 m, tới khi hai gương còn cách mũi xe hai bên khoảng 0,25 m. Đánh lái sớm hơn thì sườn trái quẹt xe bên trái.<br>2. Đánh hết lái <b>trái</b>, tiến chừng 1,8 m cho xe chếch khoảng 30°. Lúc này mũi xe bên trái ở ngang vai trái, góc trước <b>phải</b> cách SUV chừng 0,15 m: dừng.<br>3. Đánh hết lái <b>phải</b>, lùi chừng 0,35 m. Gương phải thấy mũi xe bên phải ở phía ngoài.<br>4. Đánh hết lái <b>trái</b>, tiến chừng 2,4 m. Gương trái canh sườn xe với mũi xe bên trái, góc trước phải canh đuôi SUV.<br>5. Trả thẳng lái, chạy chếch sang làn bên kia, rồi đánh trái cho xe thẳng và dừng trong ô xanh lá." });
}

export { perpRow, level1, level2, level3, level4, level5, level6 };
