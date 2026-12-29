import { box2, ringRegion } from "../../core/geometry.js";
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

  // Ghép dọc và ghép ngang: xe đang đi sang Đông, chỗ đỗ nằm bên phải (phía Nam)
  const yd = A.dock - half + D.Ed, yp = A.eb + half;
  const dockBay = box2(A.dockB - D.Rd/2, yd - 0.02, A.dockB + D.Rd/2, yd + D.Ld);
  const parkBay = box2(A.park, yp - 0.02, A.park + D.Lg, yp + D.Rg);

  // Vạch dừng: điểm trên đường + hướng xe chạy
  const at = (x, y, deg, extra) => ({ x, y, h:deg*D2R, ...extra });
  // axis: trục đèn tín hiệu; turn: xi nhan phải bật khi qua (-1 trái, 1 phải)
  const stops = {
    ped:at(63, A.start, 0), hill:at(80, A.start, 0), rail:at(A.top, 38, -90),
    x1:at(A.nb, CY+A.stop, -90, { axis:1, turn:0 }), x2:at(CX+A.stop, A.wb, 180, { axis:0, turn:0 }),
    x3:at(A.sb, CY-A.stop, 90, { axis:1, turn:-1 }), x4:at(CX-A.stop, A.eb, 0, { axis:0, turn:1 }),
  };
  const startX = 38;

  return makeLevel({
    // rotate: bản đồ 2D hiển thị xoay 90° ngược kim đồng hồ
    // margin: bánh ra khỏi làn quá chừng này là chạm bó vỉa
    course:true, rotate:true, w:SHAPE.w, h:SHAPE.h, shape:SHAPE, region:ringRegion(SHAPE.road), bRegion:ringRegion(SHAPE.roadB), D, route, half, stops, margin:0.2,
    startLine:at(startX, A.start, 0), finishLine:at(startX, A.fin, 180),
    hill:{ x:73, y:A.start, h:0, up:15, top:10, rise:1.5 },
    track:at(132, A.z - half + 0.45 + D.Bvb/2, 180, { len:car.L, w:D.Bvb }),   // (x, y) là đầu vào, ở giữa vệt
    bays:[
      { poly:dockBay, x:A.dockB, y:yd + D.Ld/2, at:[A.dockB, A.dock] },
      { poly:parkBay, x:A.park + D.Lg/2, y:yp + D.Rg/2, at:[A.park + D.Lg/2, A.eb] },
    ],
    // n: số vạch; ở ngã tư vạch đi bộ kéo hết bề rộng cả hai làn
    zebras:[at(65.4, A.start, 0, { n:5 }), at(CX, CY+6.8, -90, { n:10 }), at(CX, CY-6.8, 90, { n:10 }), at(CX+6.8, CY, 180, { n:10 }), at(CX-6.8, CY, 0, { n:10 })],
    rails:at(A.top, 32.2, -90),
    gearMarks:[123, 98, 73].map(x => at(x, A.gear, 180)),
    pedestrian:{ x:65.4, y:A.start + half + 0.9 },
    trackC:at(136, A.zC - A.hC + 0.5 + (car.tyre + 0.45)/2, 180, { len:A.truck, w:car.tyre + 0.45 }),
    buildings:[{ x0:7, x1:18, y0:80, y1:100, h:5 }],
    cars:[102.4, 104.9, 107.4].map(cy => ({ cx:11, cy, a:0 })),   // bãi xe
    // Biển chỉ hạng ở ngã rẽ (hàng trong ảnh biển, xem textures.js) và nhãn trên bản đồ
    signs:[{ x:142, y:A.start, h:0, row:0 }, { x:92, y:A.sIn[1], h:0, row:1 }, { x:26, y:A.dock, h:0, row:2 }, { x:43, y:A.dock, h:0, row:3 },
      { x:29, y:A.eb, h:0, row:2 }, { x:43, y:A.eb, h:0, row:4 }],
    tags:[[97,94,"B"], [98,70.5,"C"], [91,32,"B"], [111.5,27,"C"], [30,29,"B"], [56,32,"C1"], [35,65.5,"B"], [53,65.8,"C"]].map(([x,y,cls]) => ({ x, y, cls })),
    danger:[[A.gear, 30], [58, A.gear], [130, A.start]],   // vị trí tình huống nguy hiểm, nằm ngoài khu vực các bài
    // Biển tên bài: [bài, x, y, hướng xe chạy]; biển được dựng bên phải đường
    boards:[[1,33,A.start,0],[2,53,A.start,0],[3,69,A.start,0],[4,141,A.z,180],[5,A.nb,66,-90],[6,A.nb,32,-90],[7,20,A.dock,0],
      [9,A.top,46,-90],[10,134,A.gear,180],[8,24,A.eb,0],[11,45,A.fin,180]],
    // Mốc để dựng đường chạy và chấm điểm
    spots:{ trackY:A.z, sEntry:A.sIn, sExit:A.sOut, zExit:[97, A.z - D.Lv] },
    start:{ cx:startX - 0.35 - car.L/2, cy:A.start, a:0 },
    info:`Đường vuông góc làn ${D.Bv.toFixed(2)} m · chữ S bán kính ${D.Rn.toFixed(2)}/${D.Rtr.toFixed(2)} m · ghép dọc ${D.Ld.toFixed(2)}×${D.Rd.toFixed(2)} m · ghép ngang ${D.Lg.toFixed(2)}×${D.Rg.toFixed(2)} m.`,
    hint:"Bấm <b>Enter</b> để nhận lệnh xuất phát. Thắt dây (<b>B</b>), bật xi nhan trái (<b>Z</b>) rồi đi, tắt xi nhan sau vạch. Dừng ở vạch: đầu xe cách vạch không quá 0,5 m.<br><br><b>Sân có cả bài hạng C:</b> đường vuông góc, chữ S và các chỗ ghép to hơn là của xe tải (ghép dọc hạng C1, ghép ngang hạng C). Đọc biển và vào phần <b>HẠNG B</b>; đi nhầm là bị đình chỉ.",
  });
}

export { courseLevel };
