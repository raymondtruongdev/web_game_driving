import { inPoly, outDist } from "../../core/geometry.js";
import { wheelOut } from "../../core/level.js";
import { bodyPoly, steerAngle, toLocal, toWorld } from "../../core/vehicle.js";
import { lightPhase } from "./lights.js";
import { EX, HELP } from "./names.js";
import { G, car, level } from "../../state.js";
import { beep } from "../../ui/audio.js";
import { finish, pause } from "../../ui/banner.js";
import { $ } from "../../ui/dom.js";

/* Chấm điểm bài thi liên tục theo Phụ lục III, mục B.I, Thông tư 108/2026/TT-BCA (áp dụng từ 01/03/2027).
   Không mô phỏng: chết máy, vòng tua trên 4000 vòng/phút, dừng xe sai chỗ và xi nhan ngoài ngã tư. */
const TOTAL_TIME = 18*60, SPEED_LIMIT = 24, PART_TIME = 2*60;
// Khoảng cách dừng tới vạch (m). Ở ngã tư thông tư ghi cả 500 mm (các bước) lẫn 1000 mm (yêu cầu đạt được): lấy mức yêu cầu
const STOP_TOL = 0.5, CROSS_TOL = 1;
// Vị trí trên đường chạy (mét) gần một điểm, tìm trong khoảng [from, to]
function sAt(route, x, y, from = 0, to = Infinity) {
  let best = Infinity, s = from;
  for (const r of route) if (r.s >= from && r.s <= to) { const d = Math.hypot(r.p[0]-x, r.p[1]-y); if (d < best) { best = d; s = r.s; } }
  return s;
}
function initCourse() {
  const L = level, R = L.route, T = L.stops, at = (q, from) => sAt(R, q.x, q.y, from);
  const K = L.spots, t = L.track, B = L.bays;
  const ped = at(T.ped), hill = at(T.hill, ped), track = sAt(R, t.x, K.trackY, hill), trackEnd = sAt(R, t.x - t.len - 4, K.trackY, track),
        x1 = at(T.x1, trackEnd), sIn = sAt(R, ...K.sEntry, x1), x2 = at(T.x2, sIn), dock = sAt(R, ...B[0].at, x2), x3 = at(T.x3, dock),
        rail = at(T.rail, x3), gear = L.gearMarks.map(q => at(q, rail)), park = sAt(R, ...B[1].at, gear[2]), x4 = at(T.x4, park),
        fin = sAt(R, L.finishLine.x, L.finishLine.y, x4);
  L.marks = [  // [bài, bắt đầu tại s]
    [1, 0], [2, ped-7], [3, hill-10], [4, track-16], [5, x1-18], [6, x1+17], [5, x2-18], [7, x2+17], [5, x3-18],
    [9, x3+17], [10, rail+10], [8, park-18], [5, x4-18], [11, x4+17] ];
  // Khu vực các bài phải xong trong 2 phút: [bài, từ s, đến s]
  L.timed = [[4, track, sAt(R, ...K.zExit, trackEnd)], [6, sIn, sAt(R, ...K.sExit, sIn)], [7, dock-7, dock+9], [8, park-8, park+9], [10, gear[0], gear[2]]];
  L.pts = { gear, track, trackEnd, ped, hill, x1, x2, x3, x4, rail, dock, park, fin, end:R[R.length-1].s };
}
function newExam() {
  return { s:0, ex:1, cmd:-1, belt:false, signal:0, hazard:false, log:[], faults:[], msg:"", msgT:0, stopT:0, done:{}, wheel:{}, lineT:0,
    kerb:false, speedT:0, overT:0, light:0, lastStop:{}, parked:{}, wasIn:{}, partT:{}, topV:0, hold:0, rollFrom:null, hillStop:-1, greenAt:-1,
    danger:{ i:Math.floor(Math.random()*3), state:0, t:0 } };
}
const HAZ_KEY = '<span class="k">(H)</span><span class="t">(nút ⚠\uFE0E)</span>';
function note(msg, t = 4) { G.x.msg = msg; G.x.msgT = t; }
function penalize(pts, why) {
  G.score -= pts; G.x.log.push(`Bài ${G.x.ex}: ${why} (−${pts})`); G.x.faults.push({ ex:G.x.ex, why, pts, t:G.t }); note(`−${pts} điểm: ${why}`); beep(220, 0.35);
}
// Lỗi loại trực tiếp (thông tư gọi là đình chỉ sát hạch): tạm dừng, báo cho người chơi, cho chọn đi tiếp hoặc dừng
function disqualify(why) {
  G.x.log.push(`Bài ${G.x.ex}: ${why} (đình chỉ)`); beep(160, 0.8);
  const list = G.x.faults; list.push({ ex:G.x.ex, why, pts:0, t:G.t });
  pause("⛔ Loại trực tiếp", `Bài ${G.x.ex}: ${why}<br><small>Lần bị loại thứ ${list.filter(f => !f.pts).length}</small>`);
}
const once = (key, fn) => { if (!G.x.done[key]) { G.x.done[key] = true; fn(); } };
// Khoảng cách từ đầu xe đến vạch (dương = còn chưa tới)
function gapTo(line) {
  const [fx, fy] = toWorld(G.p, car.wb + car.fo, 0);
  return (line.x - fx)*Math.cos(line.h) + (line.y - fy)*Math.sin(line.h);
}

function courseStep(dt) {
  const L = level, x = G.x, R = L.route, P = L.pts;
  x.msgT -= dt; x.light += dt;
  // Tiến độ trên đường chạy
  const [cx, cy] = toWorld(G.p, car.wb/2, 0);
  let best = Infinity, s = x.s;
  for (const r of R) if (r.s > x.s - 3 && r.s < x.s + 8) { const d = Math.hypot(r.p[0]-cx, r.p[1]-cy); if (d < best) { best = d; s = r.s; } }
  if (best < 9) x.s = s;
  else if (!L.bays.some(b => b.area && inPoly(cx, cy, b.area))) once("route", () => disqualify("không thực hiện đúng trình tự các bài"));
  if (G.done) return;
  const mark = [...L.marks].reverse().find(m => x.s >= m[1]);
  if (mark[0] !== x.ex) { x.ex = mark[0]; note(`Bài ${x.ex}: ${EX[x.ex]}`); beep(660); }
  const stopped = Math.abs(G.v) < 0.03, moving = !stopped;
  x.stopT = stopped ? x.stopT + dt : 0;
  const halted = x.stopT > 0.4;

  // Lỗi chung
  if (x.cmd < 0 && moving) once("nocmd", () => { x.cmd = G.t; });
  const kmh = Math.abs(G.v)*3.6, inGear = x.s > P.gear[0] && x.s < P.gear[2];
  const over = kmh > SPEED_LIMIT + 0.3 && !inGear;       // bài thay đổi số không giới hạn 24 km/h
  x.speedT = over ? x.speedT + dt : 0;
  if (x.speedT > 3) { penalize(1, "chạy quá 24 km/h"); x.speedT = 0; }
  for (const [ex, from, to] of L.timed) if (x.cmd >= 0 && x.s > from && x.s < to) {
    const before = x.partT[ex] || 0, now = x.partT[ex] = before + dt;
    if (Math.floor(now/PART_TIME) > Math.floor(before/PART_TIME)) penalize(5, `quá ${2*Math.floor(now/PART_TIME)} phút chưa xong bài ${ex}`);
  }
  if (G.t > TOTAL_TIME) { x.overT += dt; if (x.overT > 3) { penalize(1, "quá tổng thời gian 18 phút"); x.overT = 0; } }
  const out = wheelOut(L, car, G.p, steerAngle(car, G.sw));
  if (out > L.margin) { if (!x.kerb) { x.kerb = true; G.hits++; disqualify("bánh xe leo lên vỉa hè"); } }
  else if (out < 0.05) x.kerb = false;                   // phải về hẳn trong làn mới tính lần leo vỉa tiếp theo
  if (G.done) return;
  if (out > 0.01) {
    if (!G.onLine) { G.onLine = true; G.lineHits++; x.lineT = 0; penalize(5, "bánh xe đè vạch"); }
    else if ((x.lineT += dt) > 5) { x.lineT = 0; penalize(5, "đè vạch quá 5 giây"); }
  } else G.onLine = false;

  // Đi nhầm vào phần sân của hạng C1, C: tim xe đã ra khỏi làn hạng B mà vẫn ở trên đường
  const stray = outDist(L.bRegion, cx, cy);
  if (stray > 1.2 && outDist(L.region, cx, cy) === 0) {
    if (!x.wrong) { x.wrong = true; disqualify("đi không đúng hình của hạng xe (vào phần hạng C1/C)"); if (G.done) return; }
  } else if (stray === 0) x.wrong = false;
  // Bài 1: xuất phát
  const past = -gapTo(L.startLine);
  if (x.cmd >= 0 && x.s < 40) {
    if (moving && x.signal !== -1 && past < 1) once("sig", () => penalize(5, "không bật xi nhan trái khi xuất phát"));
    if (moving && !x.belt) once("belt", () => penalize(5, "không thắt dây an toàn"));
    if (past > 0) x.done.crossed = true;
    if (!x.done.crossed) {
      if (G.t - x.cmd > 30) once("t30", () => disqualify("quá 30 giây chưa qua vạch xuất phát"));
      else if (G.t - x.cmd > 20) once("t20", () => penalize(5, "quá 20 giây mới qua vạch xuất phát"));
    }
    if (past > 7 && x.signal === -1) once("sigoff", () => penalize(5, "không tắt xi nhan sau khi xuất phát"));
  }
  // Vạch dừng: bài 2, 9 (mỗi lỗi −5), bài 3 (dốc)
  const stopCheck = (key, line, s0, hill) => {
    if (x.done[key] || x.s < s0 - 20 || x.s > s0 + 8) return;
    const gap = gapTo(line);
    if (halted && gap >= -0.02 && gap < 6) x.lastStop[key] = gap;
    if (gap < -0.05) {                                   // đầu xe đã vượt vạch
      const g = x.lastStop[key]; x.done[key] = true;
      if (g === undefined) hill ? disqualify("không dừng ở vạch trên dốc") : penalize(5, "không dừng xe trước vạch");
      else if (g > STOP_TOL) penalize(5, `dừng cách vạch ${g.toFixed(2)} m (quá 0,5 m)`);
      else { note("✓ Dừng đúng vạch"); beep(990); }
    }
  };
  stopCheck("ped", L.stops.ped, P.ped);
  stopCheck("rail", L.stops.rail, P.rail);
  stopCheck("hill", L.stops.hill, P.hill, true);
  // Dốc: thời gian khởi hành và tụt dốc
  if (x.ex === 3 && !x.done.hill && x.lastStop.hill !== undefined) {
    if (x.hillStop < 0) { x.hillStop = G.t; x.rollFrom = toLocal(L.hill, G.p.x, G.p.y)[0]; }
    const along = toLocal(L.hill, G.p.x, G.p.y)[0];
    x.rollFrom = Math.max(x.rollFrom, along);
    if (x.rollFrom - along > 0.5) once("roll", () => disqualify("tụt dốc quá 0,5 m"));
    if (G.t - x.hillStop > 30) once("hillt", () => disqualify("quá 30 giây chưa khởi hành qua vạch trên dốc"));
  }
  // Ngã tư
  ["x1","x2","x3","x4"].forEach(key => {
    const line = L.stops[key], s0 = P[key], axis = line.axis;
    if (x.s < s0 - 12 || x.s > s0 + 22) return;
    const gap = gapTo(line), ph = lightPhase(x.light, axis);
    if (!x.done[key]) {
      if (halted && ph === "r" && gap >= -0.02 && gap < 6) x.lastStop[key] = gap;
      if (ph === "r" && gap > -0.05) x.greenAt = -1;
      if (ph === "g" && x.greenAt < 0 && gap < 8 && gap > -0.05) x.greenAt = G.t;
      if (gap < -0.05) {
        x.done[key] = true; if (x.greenAt < 0) x.greenAt = G.t;
        if (line.turn && x.signal !== line.turn) penalize(5, `không bật xi nhan ${line.turn < 0 ? "trái" : "phải"} khi rẽ ở ngã tư`);
        if (ph === "r") penalize(10, "vượt đèn đỏ");
        else if (x.lastStop[key] > CROSS_TOL) penalize(5, "dừng đèn đỏ cách vạch quá 1 m");
      }
    }
    if (x.greenAt >= 0 && !x.done[key+"e"]) {
      const cleared = x.s > s0 + 17;           // đuôi xe đã qua khỏi ngã tư
      if (cleared) { x.done[key+"e"] = true; x.greenAt = -1; }
      else if (G.t - x.greenAt > 30) { x.done[key+"e"] = true; x.greenAt = -1; disqualify("quá 30 giây chưa qua ngã tư"); }
      else if (G.t - x.greenAt > 20) once(key+"20", () => penalize(5, "quá 20 giây mới qua ngã tư"));
    }
  });
  // Vệt bánh xe: hai bánh bên phải phải đi qua giữa hai vạch
  const tk = L.track;
  if (x.ex === 4) {
    for (const [name,u] of [["sau",0],["trước",car.wb]]) {
      const [along, side] = toLocal(tk, ...toWorld(G.p, u, car.tr/2)), off = Math.abs(side);
      if (off > 2) continue;
      if (along > 0 && along < tk.len) {
        x.wheel[name] = Math.max(x.wheel[name] || 0, off);
      } else if (along >= tk.len && x.wheel[name] !== undefined) {
        once("track"+name, () => {
          if (x.wheel[name] > tk.w/2) disqualify(`bánh ${name} bên phải không đi qua vệt bánh xe`);
          else if (x.wheel[name] > tk.w/2 - car.tyre/2) penalize(5, `bánh ${name} đè vạch vệt bánh xe`);
          else { note(`✓ Bánh ${name} qua vệt`); beep(990); }
        });
      }
    }
    if (x.s > P.trackEnd) once("trackchk", () => {
      if (x.wheel["sau"] === undefined || x.wheel["trước"] === undefined) disqualify("không đi qua vệt bánh xe");
    });
  }
  // Thay đổi số trên đường bằng: xe số tự động chỉ chấm phần tốc độ
  const [g0, g1, g2] = P.gear;
  if (x.s > g0 && x.s < g1) x.topV = Math.max(x.topV, kmh);
  if (x.s >= g1 && x.s < g2) once("gearUp", () => { if (x.topV <= SPEED_LIMIT) penalize(5, "không tăng tốc lên trên 24 km/h"); else { note("✓ Đủ tốc độ, giảm xuống dưới 24 km/h"); beep(990); } });
  if (x.s >= g2 && x.s < g2 + 8) once("gearDown", () => { if (kmh > SPEED_LIMIT) penalize(5, "không giảm tốc xuống dưới 24 km/h"); });
  // Ghép xe: toàn bộ thân xe trong ô và dừng 1 giây
  L.bays.forEach((bay, i) => {
    const ex = i ? 8 : 7, s0 = i ? P.park : P.dock;
    if (x.parked[i]) return;
    const inside = bodyPoly(car, G.p).every(([px,py]) => inPoly(px, py, bay.poly));
    if (x.ex === ex && inside) x.wasIn[i] = true;
    if (x.ex === ex && inside && halted) {
      x.hold += dt;
      if (x.hold > 0.6) { x.parked[i] = true; x.hold = 0; note("🔔 Đã ghép đúng, đi ra khỏi ô"); beep(1200, 0.5); }
    }
    if (x.s > s0 + 16) once("bay"+i, () => { const keep = x.ex; x.ex = ex; if (x.wasIn[i]) penalize(5, "ghép xe chưa có tín hiệu báo kết thúc"); else disqualify("chưa đưa toàn bộ xe vào nơi đỗ"); x.ex = G.done ? ex : keep; });
  });
  // Tình huống nguy hiểm
  const dg = x.danger, [qx, qy] = L.danger[dg.i];
  if (dg.state === 0 && Math.hypot(cx-qx, cy-qy) < 3 && moving) { dg.state = 1; dg.t = G.t; note('🚨 TÌNH HUỐNG NGUY HIỂM! Phanh dừng và bật đèn khẩn cấp ' + HAZ_KEY, 8); }
  if (dg.state === 1) {
    const e = G.t - dg.t;
    if (Math.floor(e*3) !== Math.floor((e-dt)*3)) beep(Math.floor(e*3)%2 ? 700 : 1000, 0.2);
    if (stopped) dg.stopped = true;
    if (e > 3 && !dg.stopped) once("d1", () => penalize(10, "không phanh dừng trong 3 giây"));
    if (e > 5 && !x.hazard) once("d2", () => penalize(10, "không bật đèn khẩn cấp trong 5 giây"));
    if (e > 5.2 && dg.stopped) { dg.state = 2; note(`Tắt đèn khẩn cấp ${HAZ_KEY} rồi đi tiếp`, 6); }
  }
  if (dg.state === 2 && moving) { dg.state = 3; if (x.hazard) penalize(10, "không tắt đèn khẩn cấp trước khi đi"); }
  // Bài 11: kết thúc
  if (x.s > P.fin - 8 && gapTo(L.finishLine) < -0.1) {
    if (x.signal !== 1) penalize(5, "không bật xi nhan phải khi kết thúc");
    if (G.done) return;
    const ok = G.score >= 80 && x.faults.every(f => f.pts);
    finish(ok, ok ? "✅ ĐẠT bài thi sa hình" : "❌ KHÔNG ĐẠT");
    return;
  }
  if ($("selMode").value === "exam" && G.score < 80) once("below80", () => pause("❌ Dưới 80 điểm", `Còn ${Math.max(0, G.score)} điểm, bài thi không đạt`));
}
// Bài thay đổi số cần chạy trên 24 km/h: từ vạch xanh 1 đến vạch xanh 3 bỏ giới hạn của thanh "Tốc độ tối đa"
const inSpeedTest = () => { const g = level.pts.gear; return G.x.s > g[0] && G.x.s < g[2]; };
const speedCap = () => inSpeedTest() ? 35 : 0;
// Bắt đầu luyện từ một bài bất kỳ
function jumpTo(ex) {
  const L = level, m = L.marks.find(m => m[0] === ex);
  if (!m || ex === 1) return;
  const i = L.route.findIndex(r => r.s >= m[1]), a = L.route[i].p, b = L.route[i+2].p;
  G.p = { x:a[0], y:a[1], h:Math.atan2(b[1]-a[1], b[0]-a[0]) };
  Object.assign(G.x, { s:m[1], ex, cmd:0, belt:true });
  if (L.pts.gear[1] < m[1]) G.x.done.gearUp = G.x.done.gearDown = true;
  // Các vạch dừng và chỗ đỗ nằm trước điểm bắt đầu coi như đã qua
  for (const k of ["ped","hill","x1","x2","x3","x4","rail"]) if (L.pts[k] < m[1] + 5) G.x.done[k] = G.x.done[k+"e"] = true;
  [L.pts.dock, L.pts.park].forEach((s, i) => { if (s < m[1]) G.x.parked[i] = G.x.done["bay"+i] = true; });
  if (m[1] > L.pts.trackEnd) G.x.done.trackchk = true;
  note(`Luyện từ bài ${ex}: ${EX[ex]}`);
}
function drawTask() {
  const el = $("task");
  if (!level.course) { el.style.display = "none"; return; }
  const x = G.x, P = level.pts, exam = $("selMode").value === "exam";
  el.style.display = "block";
  const m = Math.floor(G.t/60), sec = String(Math.floor(G.t%60)).padStart(2,"0");
  let extra = "";
  const lines = { 2:["ped"], 3:["hill"], 9:["rail"], 5:["x1","x2","x3","x4"] }[x.ex];
  if (lines && !exam) {
    const k = lines.find(k => !x.done[k] && Math.abs(x.s - P[k]) < 30);
    if (k) extra = ` · đầu xe cách vạch <b>${gapTo(level.stops[k]).toFixed(2)} m</b>`;
  }
  if (x.ex === 10) {
    const g = P.gear, v = (Math.abs(G.v)*3.6).toFixed(0);
    extra = x.s < g[0] ? ` · còn ${Math.max(0, g[0]-x.s).toFixed(0)} m tới vạch 1` : x.s < g[1] ? ` · <b class="up">▲ GIỮ GA, TĂNG TỐC: ${v} / 24 km/h</b>` : x.s < g[2] ? ` · <b class="down">▼ NHẢ GA, PHANH: ${v} / 24 km/h</b>` : "";
  }
  // span.k: chỉ hiện trên máy tính, span.t: chỉ hiện trên màn hình cảm ứng
  const btn = (act, on, icon, label, blink = true) => `<button data-act="${act}" class="${on ? (blink ? "on blink" : "on") : ""}" aria-label="${label}">${icon}</button>`;
  const html = `<div class="info"><div class="head"><b>Bài ${x.ex}<span class="nm">. ${EX[x.ex]}</span></b> · <b>${Math.max(0,G.score)}</b> điểm${x.faults.some(f => !f.pts) ? ` · <span class="bad">loại ${x.faults.filter(f => !f.pts).length} lần</span>` : ""} · ${m}:${sec}<span class="k"> / 18:00</span>${extra}</div>
    <div class="sub">${HELP[x.ex]}</div>
    ${x.cmd < 0 ? '<button class="go" data-act="cmd">Nhận lệnh xuất phát<span class="k"> (Enter)</span></button>' : ""}
    ${x.msgT > 0 ? `<div class="msg">${x.msg}</div>` : ""}</div>
    <div class="ctl">${btn("belt", x.belt, '<span class="t">Dây</span><span class="k">Dây an toàn (B)</span>', "Dây an toàn", false)}${btn("left", x.signal<0, '◀\uFE0E<span class="k"> Xi nhan (,)</span>', "Xi nhan trái")}${btn("haz", x.hazard, '⚠\uFE0E<span class="k"> Khẩn cấp (H)</span>', "Đèn khẩn cấp")}${btn("right", x.signal>0, '<span class="k">Xi nhan (.) </span>▶\uFE0E', "Xi nhan phải")}</div>`;
  if (html !== el._html) { el._html = html; el.innerHTML = html; }
}
function examAction(a) {
  const x = G.x;
  if (!level.course || !x) return;
  if (a === "belt") x.belt = !x.belt;
  if (a === "left") x.signal = x.signal === -1 ? 0 : -1;
  if (a === "right") x.signal = x.signal === 1 ? 0 : 1;
  if (a === "haz") x.hazard = !x.hazard;
  if (a === "cmd" && x.cmd < 0) { x.cmd = G.t; G.started = true; note("Lệnh xuất phát! Thắt dây, bật xi nhan trái rồi đi", 6); beep(880, 0.4); }
}

// Giao diện luật chơi mà main.js gọi; bài tập khác có thể cung cấp đối tượng cùng dạng
const courseRules = {
  init:level => level.marks || initCourse(),
  newState:newExam,
  step:courseStep,
  action:examAction,
  jumpTo,
  speedCap,
  crash:name => disqualify(`va chạm ${name}`),
  drawTask,
  stages:[1,2,3,4,5,6,7,9,10,8,11].map(n => ({ value:n, label:n === 1 ? "Từ đầu (bài 1)" : `Luyện từ bài ${n}: ${EX[n]}` })),
};

export { TOTAL_TIME, SPEED_LIMIT, STOP_TOL, sAt, initCourse, newExam, note, penalize, disqualify, once, gapTo, courseStep, jumpTo, drawTask, examAction, courseRules };
