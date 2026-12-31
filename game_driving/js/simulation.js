import { overlap } from "./core/geometry.js";
import { hitIndex, inTarget, updateAttitude, wheelOut } from "./core/level.js";
import { advance, steerAngle, wheelPolys } from "./core/vehicle.js";
import { G, car, keys, level, view } from "./state.js";
import { finish } from "./ui/banner.js";
import { $ } from "./ui/dom.js";
import { addFault } from "./ui/faults.js";

// Gạt cần số. Chỉ đổi được P hoặc đảo chiều tiến/lùi khi xe đã dừng
function shiftTo(gear) {
  if (gear === G.gear || G.done) return gear === G.gear;
  const stopped = Math.abs(G.v) < 0.1, dir = gear === "R" ? -1 : gear === "D" ? 1 : G.dir;
  if (!stopped && (gear === "P" || dir !== G.dir)) return false;
  if (dir !== G.dir && G.started) G.shifts++;
  G.gear = gear; G.dir = dir;
  return true;
}

// Một bước vật lý: lái, ga/phanh, va chạm, chấm điểm bài lẻ
function step(dt) {
  if (G.done || G.pause || view.guide) return;               // pause: đang hiện bảng báo lỗi loại trực tiếp
  if (level.hill) updateAttitude();
  const exam = $("selMode").value === "exam";
  // Vô lăng: giữ nguyên góc khi nhả phím (giống lúc de chậm)
  const turn = (keys.ArrowRight?1:0) - (keys.ArrowLeft?1:0);
  const rate = keys.KeyC ? 120 : 360;                           // độ/giây, giữ C để chỉnh tinh
  if (turn) { G.sw = Math.max(-car.lock, Math.min(car.lock, G.sw + turn*rate*dt)); G.center = false; }
  else if (G.center) {                                          // đang trả lái: tự quay về 0 rồi dừng
    G.sw -= Math.sign(G.sw) * Math.min(Math.abs(G.sw), 540*dt);
    if (!G.sw) G.center = false;
  }

  // Ga / phanh. W, S (↑, ↓) tự gạt số D, R khi xe đã dừng; bàn đạp GA chạy theo số đang cài
  const brake = keys.Space || keys.Brake;
  const way = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
  if (way && !brake && (Math.abs(G.v) < 0.05 || way*G.v > 0)) shiftTo(way > 0 ? "D" : "R");
  const want = brake ? 0 : way || (keys.Gas && (G.gear === "D" || G.gear === "R") ? G.dir : 0);
  const vmax = Math.max(+$("speed").value, level.rules?.speedCap?.() || 0) / 3.6, speed = Math.abs(G.v);
  let goal = want * vmax, acc = 1.5;
  if (!want || want*G.v < 0) { goal = 0; acc = brake || G.gear === "P" ? 4 : want ? 3 : 0.8; }     // m/s²: đạp phanh dừng nhanh, nhả ga chỉ trôi chậm dần
  if (G.pitch && !want && !brake && G.gear !== "P" && speed < 0.5) goal = G.v;
  G.v += Math.max(-acc*dt, Math.min(acc*dt, goal - G.v));
  if (want && level.rules) level.rules.action("cmd");
  if (want || turn) G.started = true;
  if (level.course ? G.x.cmd >= 0 : G.started) G.t += dt;
  // Dốc: nhả phanh mà không ga thì xe tụt
  if (G.pitch && !want && !brake && G.gear !== "P") G.v -= 9.8*Math.sin(G.pitch)*0.5*dt + Math.sign(G.v)*Math.min(Math.abs(G.v), 0);

  const d = steerAngle(car, G.sw);
  G.blocked = Math.max(0, G.blocked - dt); if (G.msgT > 0) G.msgT -= dt;
  if (Math.abs(G.v) > 1e-4) {
    const np = advance(car, G.p, d, G.v*dt);
    const hit = hitIndex(level, car, np);
    if (hit >= 0) {
      if (!G.blocked) {                  // còn tì vào vật cản thì chỉ tính một lần
        const o = level.solidOf[hit]; G.hits++;
        if (level.rules) level.rules.crash?.(o.name); else addFault(o.kind, `Va chạm ${o.name}`);
        if (exam && !level.rules) { G.score = 0; return finish(false, `❌ Trượt: va chạm ${o.name}`); }
      }
      G.blocked = 0.6; G.v = 0;
    } else {
      G.p = np;
      const last = G.trail[G.trail.length-1];
      if (!last || Math.hypot(np.x-last.x, np.y-last.y) > 0.08) {
        G.trail.push({ x:np.x, y:np.y, w:wheelPolys(car, np, d).map(q => [(q[0][0]+q[2][0])/2, (q[0][1]+q[2][1])/2]) });
        if (G.trail.length > 1500) G.trail.shift();
      }
    }
  }
  if (level.rules) return level.rules.step(dt);
  let on;
  if (level.region) {
    const out = wheelOut(level, car, G.p, d);
    on = out > 0.01;
    if (out > 0.2) { if (!G.kerb) { G.kerb = true; G.hits++; addFault("kerb", "Bánh xe leo lên vỉa hè"); if (exam) return finish(false, "❌ Đình chỉ: bánh xe leo lên vỉa hè"); } }
    else G.kerb = false;
  } else on = wheelPolys(car, G.p, d).some(w => level.touch.some(l => overlap(w, l)));
  if (on && !G.onLine) { G.lineHits++; G.score -= 5; addFault("line", "Bánh xe đè vạch"); }
  G.onLine = on;

  if (exam) {
    if (G.t > 120) return finish(false, "⏱ Trượt: quá 120 giây");
    if (Math.max(0, G.score) < 80) return finish(false, "❌ Trượt: dưới 80 điểm");
  }
  if (Math.abs(G.v) < 0.02 && !want && inTarget(level, car, G.p)) finish(true, `✅ Đạt! ${level.done || "Xe đã vào đúng vị trí"}`);
}

export { step, shiftTo };
