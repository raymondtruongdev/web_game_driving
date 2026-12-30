import { ringRegion } from "../../core/geometry.js";
import { dims, makeLevel } from "../../core/level.js";
import { D2R } from "../../core/vehicle.js";
import { SHAPE } from "./shape.js";

/* Bài thi liên tục: chỉ chứa mặt bằng (vị trí, kích thước). Luật chấm điểm ở exam.js.
   Đơn vị mét, trục x sang Đông, trục y xuống Nam. Đường viền mặt đường nằm trong shape.js, sinh bởi
   tools/course_shape.py; file này đặt vạch dừng, biển, đèn... theo các mốc SHAPE.at. */

function courseLevel(car) {
  for (const k in SHAPE.car) if (SHAPE.car[k] !== car[k]) throw new Error("Thông số xe đã đổi: chạy lại tools/course_shape.py");
  const D = dims(car), half = D.Bv/2, A = SHAPE.at, CX = A.cx, CY = A.cy;

  // Đường chạy theo đúng thứ tự thi, lấy mẫu dày để bám tiến độ
  const route = [];
  for (const p of SHAPE.route) {
    const last = route[route.length-1];
    if (!last) { route.push({ p, s:0 }); continue; }
    const l = Math.hypot(p[0]-last.p[0], p[1]-last.p[1]), k = Math.ceil(l/0.5);
    for (let i = 1; i <= k; i++) route.push({ p:[last.p[0] + (p[0]-last.p[0])*i/k, last.p[1] + (p[1]-last.p[1])*i/k], s:last.s + l*i/k });
  }

  // Vạch dừng: điểm trên đường + hướng xe chạy
  const at = (x, y, deg, extra) => ({ x, y, h:deg*D2R, ...extra });
  // axis: trục đèn tín hiệu; turn: xi nhan phải bật khi qua (-1 trái, 1 phải); wide: vạch kẻ hết đường hai làn
  const stops = {
    ped:at(58.6, A.start, 0, { wide:true }), hill:at(90, A.start, 0, { wide:true }), rail:at(A.xr, 28, -90, { wide:true }),
    x1:at(A.nb, CY+A.stop, -90, { axis:1, turn:0 }), x2:at(CX+A.stop, A.wb, 180, { axis:0, turn:0 }),
    x3:at(A.sb, CY-A.stop, 90, { axis:1, turn:-1 }), x4:at(CX-A.stop, A.eb, 0, { axis:0, turn:1 }),
  };
  const startX = 33, mid = poly => [0, 1].map(k => (poly[0][k] + poly[2][k])/2);
  const [dx, dy] = mid(A.dockBay), [px, py] = mid(A.parkBay);

  return makeLevel({
    // rotate: bản đồ 2D hiển thị xoay 90° ngược kim đồng hồ
    // margin: bánh ra khỏi làn quá chừng này là chạm bó vỉa
    course:true, rotate:true, w:SHAPE.w, h:SHAPE.h, shape:SHAPE, region:ringRegion(SHAPE.road), bRegion:ringRegion(SHAPE.roadB), D, route, half, stops, margin:0.2,
    startLine:at(startX, A.start, 0, { wide:true }), finishLine:at(24, A.fin, 180, { wide:true }),
    // Dốc chiếm cả hai làn: tim dốc nằm giữa đường
    hill:{ x:83, y:A.start - half, h:0, up:15, top:10, rise:1.5, half:2*half },
    track:at(134, A.z - half + 0.45 + D.Bvb/2, 180, { len:car.L, w:D.Bvb }),   // (x, y) là đầu vào, ở giữa vệt
    bays:[   // a: hướng đầu xe khi đã đỗ; area: ngách ghép dọc, nằm ngoài đường chạy
      { poly:A.dockBay, x:dx, y:dy, a:0, at:[A.dock, A.wb], area:A.dockArea },
      { poly:A.parkBay, x:px, y:py, a:0, at:[px, A.eb] },
    ],
    // n: số vạch; vạch đi bộ kéo hết bề rộng đường
    zebras:[at(62.2, A.start - half, 0, { n:9 }), at(CX, CY+6.8, -90, { n:10 }), at(CX, CY-6.8, 90, { n:10 }), at(CX+6.8, CY, 180, { n:10 }), at(CX-6.8, CY, 0, { n:10 })],
    rails:at(A.xr - half, 22.2, -90),
    gearMarks:[124, 99, 74].map(x => at(x, A.out, 180)),
    pedestrian:{ x:62.2, y:A.start + half + 0.9 },
    trackC:at(136, A.zC - A.hC + 0.5 + (car.tyre + 0.45)/2, 180, { len:A.truck, w:car.tyre + 0.45 }),
    buildings:[{ x0:23, x1:42, y0:89, y1:97.5, h:5 }],
    cars:[48, 51, 54].map(cx => ({ cx, cy:93.5, a:-90 })),   // bãi xe
    // Biển chỉ hạng (hàng trong ảnh biển, xem textures.js) và nhãn trên bản đồ. off: khoảng cách ngang từ tim làn tới biển
    signs:[{ x:A.xr, y:98, h:-90, row:0 }, { x:85.5, y:A.sLane, h:0, row:1, off:4.4 }, { x:41, y:A.wb, h:180, row:2 }, { x:42, y:A.inn, h:0, row:3 },
      { x:44.5, y:A.eb, h:0, row:2, off:A.off + 0.8 }, { x:26, y:A.eb, h:0, row:4, off:A.off + 0.8 }],
    tags:[[103.5,26,"B"], [126,22,"C"], [132,95.4,"B"], [122,77.5,"C"], [22.5,46,"B"], [64.5,34,"C1"], [54,68,"B"], [26,70.4,"C"]].map(([x,y,cls]) => ({ x, y, cls })),
    danger:[[A.out, 30], [50, A.out], [130, A.start]],   // vị trí tình huống nguy hiểm, nằm ngoài khu vực các bài
    // Biển tên bài: [bài, x, y, hướng xe chạy, khoảng cách ngang]; biển được dựng bên phải đường
    boards:[[1,28,A.start,0],[2,54,A.start,0],[3,80,A.start,0],[4,140,A.z,180],[5,A.nb,70,-90],[6,A.sIn[0],30,90],[7,46,A.wb,180],
      [8,34.3,A.eb,0,A.off + 0.8],[9,A.xr,33,-90],[10,130,A.out,180],[11,50,A.fin,180]],
    // Mốc để dựng đường chạy và chấm điểm
    spots:{ trackY:A.z, sEntry:A.sIn, sExit:A.sOut, zExit:A.zExit },
    start:{ cx:startX - 0.35 - car.L/2, cy:A.start, a:0 },
    info:`Đường vuông góc làn ${D.Bv.toFixed(2)} m · chữ S bán kính ${D.Rn.toFixed(2)}/${D.Rtr.toFixed(2)} m · ghép dọc ${D.Ld.toFixed(2)}×${D.Rd.toFixed(2)} m · ghép ngang ${D.Lg.toFixed(2)}×${D.Rg.toFixed(2)} m.`,
    hint:"Bấm <b>Nhận lệnh xuất phát</b><span class=k> (Enter)</span>. Thắt dây<span class=k> (<b>B</b>)</span>, bật xi nhan trái<span class=k> (phím <b>,</b>)</span> rồi đi, tắt xi nhan sau vạch. Dừng ở vạch: đầu xe cách vạch không quá 0,5 m.<br><br><b>Sân có cả bài hạng C:</b> đường vuông góc, chữ S và các chỗ ghép to hơn là của xe tải (ghép dọc hạng C1, ghép ngang hạng C). Đọc biển và vào phần <b>HẠNG B</b>; đi nhầm là bị đình chỉ.",
  });
}

export { courseLevel };
