import { box2 } from "../core/geometry.js";
import { bayLines, dims, makeLevel } from "../core/level.js";
import { D2R, rect } from "../core/vehicle.js";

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

export { perpRow, level1, level2, level3, level4, level5 };
