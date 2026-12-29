import { box2, newPath } from "../../core/geometry.js";
import { dims, makeLevel } from "../../core/level.js";
import { D2R } from "../../core/vehicle.js";

/* Bài thi liên tục: chỉ chứa mặt bằng (vị trí, kích thước). Luật chấm điểm ở exam.js.
   Đơn vị mét, trục x sang Đông, trục y xuống Nam. Bố cục bám theo sơ đồ sa hình thực tế (bản in của
   trung tâm sát hạch), chỉ giữ các bài hạng B; kích thước từng bài lấy theo QCVN 15:2026/BCA (xem dims). */

// Ngã tư và hai cặp làn đi qua nó
// Tim hai làn ngược chiều cách tim đường LANE m: hai vạch giới hạn chập thành một vạch trắng liền đậm
const CX = 72, CY = 53.5, LANE = 2, SB = CX-LANE, NB = CX+LANE, WB = CY-LANE, EB = CY+LANE;
// Các trục đường chính
const YT = 7,            // đường bằng (tăng tốc) ở cạnh trên
      XL = 5, XR = 144,  // hai cạnh trái, phải
      XI = 11,           // đường trong bên trái
      YD = 13.5,         // đường ghép dọc
      YTR = 65.2,        // vệt bánh xe
      YF = 73,           // đoạn kết thúc
      YS = 102,          // đoạn xuất phát
      YB4 = 91;          // vệt bánh xe và đường vuông góc hạng B
// Xe tải mẫu hạng C (mức tối thiểu của QCVN 15:2026), chỉ dùng để vẽ các bài hạng C
const TRUCK = { L:8, W:2.3, turn:7.2 };

// Dải đường có bề rộng thay đổi: rộng 2*end trên đoạn `flat0` mét đầu và `flat1` mét
// cuối (đoạn chạy chung với làn B), mở dần đến 2*mid sau `run` mét.
// Trả về các tứ giác chung cạnh [trái, trái kế, phải kế, phải] nên mép đường liền, không gờ.
function taper(pts, end, mid, run, flat0, flat1) {
  const q = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i-1], b = pts[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]), k = Math.ceil(l/1);
    if (l < 1e-6) continue;
    for (let j = 1; j <= k; j++) q.push([a[0] + (b[0]-a[0])*j/k, a[1] + (b[1]-a[1])*j/k]);
  }
  const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i-1] + Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1]));
  const total = s[s.length-1];
  const sides = q.map((p, i) => {
    const a = q[Math.max(0, i-1)], b = q[Math.min(q.length-1, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const n = [-(b[1]-a[1])/l, (b[0]-a[0])/l], u = Math.min(1, Math.max(0, Math.min(s[i] - flat0, total - s[i] - flat1)/run));
    const w = end + (mid - end)*u*u*(3 - 2*u);
    return [[p[0] - n[0]*w, p[1] - n[1]*w], [p[0] + n[0]*w, p[1] + n[1]*w]];
  });
  return sides.slice(1).map(([l, r], i) => [sides[i][0], l, r, sides[i][1]]);
}

function courseLevel(car) {
  const D = dims(car), half = D.Bv/2;
  const W = 152, H = 112;

  /* ----- Đường chạy, theo đúng thứ tự thi ----- */
  // Xuất phát (sang Đông) -> người đi bộ -> dốc -> vệt bánh xe -> đường vuông góc -> qua ngã tư lên phía Bắc
  const xv = 93, y2 = YB4 - D.Lv;
  const s1 = newPath(22, YS).corners(5.5, [XR,YS], [XR,YB4], [115,YB4]).corners(2.3, [xv,YB4], [xv,y2], [xv-4,y2]).corners(7, [NB,y2], [NB,CY+8]);
  // Đường vòng quanh co (chữ S): hai cung 135°, bán kính tâm Rm, hai tâm cách Sqc
  const xs = 100, ys = 18, o1 = [xs, ys + D.Rm], o2 = [o1[0] + D.Sqc*Math.SQRT1_2, o1[1] + D.Sqc*Math.SQRT1_2];
  const s2 = newPath(NB, CY-8).corners(7, [NB,ys], [xs,ys]).arc(o1[0], o1[1], 270, 405).arc(o2[0], o2[1], 225, 90);
  const sy = s2.pts[s2.pts.length-1][1];
  s2.corners(7, [122,sy], [122,WB], [CX+6,WB]);
  // Qua ngã tư sang Tây -> ghép dọc -> xuống ngã tư, rẽ trái -> đường sắt -> đường bằng
  const s3 = newPath(CX-6, WB).corners(7, [XI,WB], [XI,YD], [SB,YD], [SB,EB], [XR,EB], [XR,YT], [XL,YT], [XL,EB], [22,EB]);
  // -> ghép ngang -> ngã tư, rẽ phải -> kết thúc
  const s4 = newPath(22, EB).corners(5.5, [SB,EB], [SB,YF], [58,YF]).L(22, YF);
  const link1 = [[NB,CY+8],[NB,CY-8]], link2 = [[CX+6,WB],[CX-6,WB]];
  const pieces = [s1.pts, link1, s2.pts, link2, s3.pts, s4.pts];

  const route = [];
  pieces.forEach(pts => pts.forEach(p => {
    const last = route[route.length-1];
    if (!last) return route.push({ p, s:0 });
    const l = Math.hypot(p[0]-last.p[0], p[1]-last.p[1]), k = Math.ceil(l/0.5);   // lấy mẫu dày để bám tiến độ
    for (let i = 1; i <= k; i++) route.push({ p:[last.p[0] + (p[0]-last.p[0])*i/k, last.p[1] + (p[1]-last.p[1])*i/k], s:last.s + l*i/k });
  }));

  /* ----- Ghép dọc: xe đang đi sang Đông, chỗ đỗ nằm bên phải (phía Nam) ----- */
  const xb = 35, yN = YD - half;
  const dockRoad = box2(xb - D.Rd/2 - D.Ed, yN, xb + D.Rd/2 + D.Ed, yN + D.Ed);
  const dockBay = box2(xb - D.Rd/2, yN + D.Ed - 0.02, xb + D.Rd/2, yN + D.Ed + D.Ld);
  /* ----- Ghép ngang: xe đang đi sang Đông, chỗ đỗ nằm bên phải (phía Nam) ----- */
  const xp = 33, yw = EB + half;
  const parkBay = box2(xp, yw - 0.02, xp + D.Lg, yw + D.Rg);

  /* ----- Phần của hạng C: vẽ như sân thật để người thi hạng B tập nhận đường, đi vào là sai bài ----- */
  const Dc = dims({ ...TRUCK, tyre:car.tyre }), halfC = Dc.Bv/2;
  // Vuông góc hạng C: không rẽ ở ngã đầu mà chạy tiếp lên phía Bắc
  const zc = newPath(XR, YB4).corners(7, [XR,YTR], [112,YTR]).corners(3, [112,75], [104,75]).corners(7, [NB,75], [NB,CY+8]);
  // Chữ S hạng C: đi thẳng qua chỗ rẽ của hạng B
  const xc = 118, c1 = [xc, ys + Dc.Rm], c2 = [c1[0] + Dc.Sqc*Math.SQRT1_2, c1[1] + Dc.Sqc*Math.SQRT1_2];
  const sc = newPath(xs, ys).L(xc, ys).arc(c1[0], c1[1], 270, 405).arc(c2[0], c2[1], 225, 90);
  const scy = sc.pts[sc.pts.length-1][1];
  sc.corners(5, [137,scy], [137,WB], [122,WB]);
  // Ghép dọc hạng C
  const xbc = 55, edC = 1.2*TRUCK.L, ldC = TRUCK.L + 1, rdC = TRUCK.W + 1;
  const dockRoadC = box2(xbc - rdC/2 - edC, yN, xbc + rdC/2 + edC, yN + edC);
  const dockBayC = box2(xbc - rdC/2, yN + edC - 0.02, xbc + rdC/2, yN + edC + ldC);

  const bStrips = [s1, s2, s3, s4, { pts:link1 }, { pts:link2 }].map(s => ({ pts:s.pts, half }));
  // hai đầu nhánh C thu hẹp dần về bằng làn B để mép đường chỗ tách/nhập không bị gờ
  const roadC = [...taper(zc.pts, half, halfC, 9, 1, 13), ...taper(sc.pts, half, halfC, 9, 2, 8)];
  const bPolys = [dockRoad, dockBay, parkBay, box2(CX-3.9, CY-3.9, CX+3.9, CY+3.9)], cPolys = [...roadC, dockRoadC, dockBayC];
  const bRegion = { strips:bStrips, polys:bPolys };
  const region = { strips:bStrips, polys:[...bPolys, ...cPolys] };

  // Vạch dừng: điểm trên đường + hướng xe chạy
  const at = (x, y, deg, extra) => ({ x, y, h:deg*D2R, ...extra });
  // axis: trục đèn tín hiệu; turn: xi nhan phải bật khi qua (-1 trái, 1 phải)
  const stops = {
    ped:at(55, YS, 0), hill:at(80, YS, 0), rail:at(XR, 38, -90),
    x1:at(NB, CY+7.4, -90, { axis:1, turn:0 }), x2:at(CX+7.4, WB, 180, { axis:0, turn:0 }),
    x3:at(SB, CY-7.4, 90, { axis:1, turn:-1 }), x4:at(CX-7.4, EB, 0, { axis:0, turn:1 }),
  };

  return makeLevel({
    // rotate: bản đồ 2D hiển thị xoay 90° ngược kim đồng hồ
    course:true, rotate:true, w:W, h:H, region, bRegion, cPolys, D, route, half, stops, margin:0.7,
    startLine:at(32, YS, 0), finishLine:at(32, YF, 180),
    hill:{ x:73, y:YS, h:0, up:15, top:10, rise:1.5 },
    track:at(125, YB4, 180, { len:car.L, w:D.Bvb, y:YB4 - 0.55 }),   // (x, y) là đầu vào, ở giữa vệt
    bays:[
      { poly:dockBay, x:xb, y:yN + D.Ed + D.Ld/2, at:[xb, YD] },
      { poly:parkBay, x:xp + D.Lg/2, y:yw + D.Rg/2, at:[xp + D.Lg/2, EB] },
    ],
    cross:{ x:CX, y:CY },
    zebras:[at(56.9, YS, 0), at(NB, CY+5.8, -90), at(CX+5.8, WB, 180), at(SB, CY-5.8, 90), at(CX-5.8, EB, 0)],
    rails:at(XR, 32.2, -90),
    gearMarks:[105, 80, 55].map(x => at(x, YT, 180)),
    pedestrian:{ x:56.9, y:YS + half + 0.9 },
    trackC:at(128, YTR, 180, { len:TRUCK.L, w:car.tyre + 0.45, y:YTR - 0.75 }),
    buildings:[{ x0:12, x1:36, y0:80, y1:92, h:5 }],
    paved:[{ x0:12, x1:62, y0:78, y1:100 }],
    // Các khu bài thi được tô nền sáng: chữ S, chữ Z, vệt bánh xe
    zones:[{ x0:xs, x1:o2[0] + D.Rm + 1, y0:ys - 3, y1:sy + 3 }, { x0:xv - 14, x1:xv + 3, y0:y2 - 1, y1:YB4 + 1 }, { x0:118, x1:133, y0:YB4 - 1, y1:YB4 + 1 },
      { x0:xc, x1:c2[0] + Dc.Rm + 1, y0:ys - 4, y1:scy + 4 }, { x0:96, x1:120, y0:YTR - 1, y1:76 }],
    // Biển chỉ hạng ở ngã rẽ (hàng trong ảnh biển, xem textures.js) và nhãn trên bản đồ
    signs:[{ x:134, y:YS, h:0, row:0 }, { x:96, y:ys, h:0, row:1 }, { x:26, y:YD, h:0, row:2 }, { x:43, y:YD, h:0, row:3 }],
    tags:[[86,87,"B"], [106,70,"C"], [103,40,"B"], [128,31,"C"], [35,26,"B"], [55,38,"C"], [33,66,"B"]].map(([x,y,cls]) => ({ x, y, cls })),
    cars:[{ cx:46, cy:86, a:-90 }, { cx:49.5, cy:86, a:-90 }, { cx:53, cy:86, a:-90 }],   // bãi xe
    danger:[[XL,30], [100,YT], [125,YS]],   // vị trí tình huống nguy hiểm
    // Biển tên bài: [bài, x, y, hướng xe chạy]; biển được dựng bên phải đường
    boards:[[1,27,YS,0],[2,47,YS,0],[3,69,YS,0],[4,134,YB4,180],[5,NB,66,-90],[6,90,ys,0],[7,20,YD,0],
      [8,XR,46,-90],[9,126,YT,180],[10,25,EB,0],[11,45,YF,180]],
    // Mốc để dựng đường chạy và chấm điểm
    spots:{ trackY:YB4, sEntry:[xs, ys], gear:[75, YT] },
    start:{ cx:31.65 - car.L/2, cy:YS, a:0 },
    info:`Đường vuông góc làn ${D.Bv.toFixed(2)} m · chữ S bán kính ${D.Rn.toFixed(2)}/${D.Rtr.toFixed(2)} m · ghép dọc ${D.Ld.toFixed(2)}×${D.Rd.toFixed(2)} m · ghép ngang ${D.Lg.toFixed(2)}×${D.Rg.toFixed(2)} m.`,
    hint:"Bấm <b>Enter</b> để nhận lệnh xuất phát. Thắt dây (<b>B</b>), bật xi nhan trái (<b>Z</b>) rồi đi, tắt xi nhan sau vạch. Dừng ở vạch: đầu xe cách vạch không quá 0,5 m.<br><br><b>Sân có cả bài hạng C:</b> chữ Z, chữ S và chỗ ghép dọc to hơn là của xe tải. Gặp ngã rẽ, đọc biển và đi nhánh <b>HẠNG B</b>; đi nhầm là bị đình chỉ.",
  });
}

export { courseLevel };
