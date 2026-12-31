import { D2R, ackermann, steerAngle } from "../core/vehicle.js";
import { box } from "./map2d.js";
import { G, car, level } from "../state.js";
import { $ } from "../ui/dom.js";
import { total } from "../ui/faults.js";

// Bảng bên phải: vô lăng, số liệu, khung gầm
const wheelCv = $("wheel"), wctx = wheelCv.getContext("2d");
const padCv = $("pad"), pctx = padCv.getContext("2d");   // vô lăng cảm ứng ở góc màn hình
const gearBtns = [...document.querySelectorAll("button[data-gear]")];
const chCtx = $("chassis").getContext("2d");
function renderHud() {
  drawWheel(wctx); if (padCv.clientWidth) drawWheel(pctx);
  drawChassis();
  for (const b of gearBtns) b.classList.toggle("on", b.dataset.gear === G.gear);

  const d = steerAngle(car, G.sw), [dl,dr] = ackermann(car, d), turns = Math.abs(G.sw)/360;
  $("wheelText").innerHTML = Math.abs(G.sw) < 1 ? "<b>Lái thẳng</b>" :
    `Đánh <b>${G.sw > 0 ? "phải" : "trái"}</b> ${Math.round(Math.abs(G.sw))}° (${turns.toFixed(2)} vòng)${Math.abs(G.sw) >= car.lock-1 ? " · <b>hết lái</b>" : ""}`;
  $("sSpeed").textContent = (Math.abs(G.v)*3.6).toFixed(1);
  $("sRadius").textContent = Math.abs(d) < 0.01 ? "∞" : Math.abs(car.wb/Math.tan(d)).toFixed(2) + " m";
  $("sAngles").textContent = `${Math.round(Math.abs(dl)/D2R)}° / ${Math.round(Math.abs(dr)/D2R)}°`;
  $("sTime").textContent = Math.floor(G.t) + " s";
  const exam = $("selMode").value === "exam";
  $("sScoreLabel").textContent = exam || level.course ? "Điểm" : "Tổng số lỗi";
  $("sScore").textContent = exam || level.course ? Math.max(0,G.score) : total();
}

// Sơ đồ khung gầm: góc thật của từng bánh
function drawChassis() {
  const c = chCtx, d = steerAngle(car, G.sw), [dl,dr] = ackermann(car, d), t = car.tr/2;
  const k = 118, X = v => 260 + v*k, Y = u => 395 - u*k;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,520,480);
  c.strokeStyle = "#6b7280"; c.lineWidth = 8;
  for (const [a,b] of [[[-t,0],[t,0]],[[-t,car.wb],[t,car.wb]],[[0,0],[0,car.wb]]]) { c.beginPath(); c.moveTo(X(a[0]),Y(a[1])); c.lineTo(X(b[0]),Y(b[1])); c.stroke(); }
  for (const [v,u,a] of [[-t,0,0],[t,0,0],[-t,car.wb,dl],[t,car.wb,dr]]) {
    c.save(); c.translate(X(v),Y(u)); c.rotate(a);
    box(c,-15,-38,30,76,8,"#0b0c0e"); c.strokeStyle = "#ffe14d"; c.lineWidth = 3; c.strokeRect(-15,-38,30,76);
    if (u) { c.setLineDash([9,7]); c.beginPath(); c.moveTo(0,-38); c.lineTo(0,-84); c.stroke(); c.setLineDash([]); }
    c.restore();
  }
  c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "bold 34px system-ui";
  c.fillText(Math.round(Math.abs(dl)/D2R)+"°", X(-t), Y(car.wb)+80); c.fillText(Math.round(Math.abs(dr)/D2R)+"°", X(t), Y(car.wb)+80);
  c.fillStyle = "#9aa3b0"; c.font = "24px system-ui";
  c.fillText("Trái", X(-t), 462); c.fillText("Phải", X(t), 462); c.fillText("cầu sau", 260, Y(0)+32);
}

// Vô lăng ba chấu đáy phẳng, giống vô lăng trong buồng lái
function drawWheel(c) {
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,340,340); c.translate(170,170); c.rotate(G.sw*D2R);
  const rim = () => { c.beginPath(); c.arc(0,0,145,Math.PI/2+0.52,Math.PI/2-0.52); c.closePath(); };
  c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#3a414d"; c.lineWidth = 30; rim(); c.stroke();
  c.strokeStyle = "#4c5563"; c.lineWidth = 3; rim(); c.stroke();
  c.strokeStyle = "#1a1d23"; c.lineWidth = 34; c.beginPath(); c.moveTo(-128,4); c.lineTo(128,4); c.stroke();
  c.strokeStyle = "#a9adb5"; c.lineWidth = 11; for (const k of [-1,1]) { c.beginPath(); c.moveTo(k*28,30); c.lineTo(k*44,118); c.stroke(); }
  c.fillStyle = "#2a303a"; c.beginPath(); c.roundRect(-54,-42,108,88,30); c.fill();
  c.strokeStyle = "#e2492f"; c.lineWidth = 30; c.lineCap = "butt"; c.beginPath(); c.arc(0,0,145,-Math.PI/2-0.08,-Math.PI/2+0.08); c.stroke();
}

export { wheelCv, padCv, renderHud };
