import { overlap } from "./core/geometry.js";
import { collides, inTarget, updateAttitude, wheelOut } from "./core/level.js";
import { advance, steerAngle, wheelPolys } from "./core/vehicle.js";
import { G, car, keys, level } from "./state.js";
import { finish } from "./ui/banner.js";
import { $ } from "./ui/dom.js";

// Một bước vật lý: lái, ga/phanh, va chạm, chấm điểm bài lẻ
function step(dt) {
  if (G.done) return;
  if (level.hill) updateAttitude();
  const exam = $("selMode").value === "exam";
  // Vô lăng: giữ nguyên góc khi nhả phím (giống lúc de chậm)
  const turn = (keys.ArrowRight?1:0) - (keys.ArrowLeft?1:0);
  const rate = keys.ShiftLeft || keys.ShiftRight ? 120 : 360;   // độ/giây, giữ Shift để chỉnh tinh
  if (turn) G.sw = Math.max(-car.lock, Math.min(car.lock, G.sw + turn*rate*dt));
  else if (keys.KeyC) G.sw -= Math.sign(G.sw) * Math.min(Math.abs(G.sw), rate*dt);

  // Ga / phanh
  const vmax = +$("speed").value / 3.6;
  const want = keys.Space ? 0 : (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
  let goal = want * vmax, acc = 1.0;
  if (!want || want*G.v < 0) { goal = 0; acc = 3.0; }
  if (G.pitch && !want && !keys.Space && Math.abs(G.v) < 0.5) goal = G.v;
  G.v += Math.max(-acc*dt, Math.min(acc*dt, goal - G.v));
  if (want && want*G.v >= 0 && want !== G.dir) { G.dir = want; if (G.started) G.shifts++; }
  if (want && level.rules) level.rules.action("cmd");
  if (want || turn) G.started = true;
  if (level.course ? G.x.cmd >= 0 : G.started) G.t += dt;
  // Dốc: nhả phanh mà không ga thì xe tụt
  if (G.pitch && !want && !keys.Space) G.v -= 9.8*Math.sin(G.pitch)*0.5*dt + Math.sign(G.v)*Math.min(Math.abs(G.v), 0);

  const d = steerAngle(car, G.sw);
  G.blocked = Math.max(0, G.blocked - dt);
  if (Math.abs(G.v) > 1e-4) {
    const np = advance(car, G.p, d, G.v*dt);
    if (collides(level, car, np)) {
      if (!G.blocked) { G.hits++; if (exam) { G.score = 0; return finish(false, "❌ Trượt: xe va chạm"); } }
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
    if (out > 0.2) { if (!G.kerb) { G.kerb = true; G.hits++; if (exam) return finish(false, "❌ Đình chỉ: bánh xe leo lên vỉa hè"); } }
    else G.kerb = false;
  } else on = wheelPolys(car, G.p, d).some(w => level.touch.some(l => overlap(w, l)));
  if (on && !G.onLine) { G.lineHits++; G.score -= 5; }
  G.onLine = on;

  if (exam) {
    if (G.t > 120) return finish(false, "⏱ Trượt: quá 120 giây");
    if (Math.max(0, G.score) < 80) return finish(false, "❌ Trượt: dưới 80 điểm");
  }
  if (Math.abs(G.v) < 0.02 && !want && inTarget(level, car, G.p)) finish(true, "✅ Đạt! Xe đã vào đúng vị trí");
}

export { step };
