import { D2R } from "./core/vehicle.js";
import { padCv, wheelCv } from "./render/hud.js";
import { mapCv } from "./render/map2d.js";
import { glCv } from "./render3d/gl.js";
import { GEARS, RIM, centerScreen, leverKnob, wheelPoint } from "./render3d/cockpit.js";
import { mirrorDefs } from "./render3d/mirrors.js";
import { shiftTo } from "./simulation.js";
import { G, car, keys, level, view } from "./state.js";
import { resume } from "./ui/banner.js";
import { $ } from "./ui/dom.js";
import { guideKey, openGuide } from "./ui/guide.js";

// Bàn phím, nút cảm ứng và chuột
let onReset = () => {};
const dragView = { yaw:0, pitch:0 };
let imeTimer;
function warnIME() {
  $("ime").style.display = "block"; clearTimeout(imeTimer);
  imeTimer = setTimeout(() => $("ime").style.display = "none", 5000);
}
function initInput(reset) {
onReset = reset;
addEventListener("keydown", e => {
  if (view.guide) { if (!e.metaKey && !e.ctrlKey) e.preventDefault(); return guideKey(e.code, true); }
  if (/^(Arrow|Space)/.test(e.code)) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); }
  // Bộ gõ tiếng Việt thay phím bằng ký tự có dấu (aa → â, dd → đ, w → ư): bỏ qua và nhắc người chơi
  if (e.isComposing || (e.key.length === 1 && e.key.charCodeAt(0) > 127)) { warnIME(); return; }
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") G.center = true;      // trả lái thẳng
  if (e.code === "Slash") { e.preventDefault(); return openGuide(); }
  if (e.code === "KeyR") onReset();
  if (e.code === "KeyG") $("cbPath").click();
  if (e.code === "KeyT") $("cbTrail").click();
  const act = { KeyB:"belt", Comma:"left", Period:"right", KeyH:"haz", Enter:"cmd", NumpadEnter:"cmd" }[e.code];
  if (G.pause && act === "cmd") { e.preventDefault(); return resume(); }
  if (act) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); level.rules?.action(act); }
  if (e.code === "KeyO") view.overview = !view.overview;
  if (e.code === "KeyM") $("cbInset").click();
  if (e.code === "KeyK") $("cbCam").click();
  if (e.code === "KeyV") { const v = $("selView"); v.selectedIndex = (v.selectedIndex+1) % 3; v.onchange({ target:v }); }
});
addEventListener("keyup", e => { keys[e.code] = false; if (view.guide) guideKey(e.code, false); });
addEventListener("blur", () => Object.keys(keys).forEach(k => keys[k] = false));
document.querySelectorAll("#touch button[data-k]").forEach(b => {
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[b.dataset.k] = true; b.classList.add("on"); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { keys[b.dataset.k] = false; b.classList.remove("on"); };
});
document.querySelectorAll("button[data-gear]").forEach(b => b.onpointerdown = e => { e.preventDefault(); shiftTo(b.dataset.gear); });

/* Kéo: nắm vô lăng = xoay tròn; nắm cần số = gạt số; chuột phải, hoặc ngón tay chỗ khác trên khung lái = nhìn quanh;
   chuột trái chỗ khác = không làm gì. Mỗi ngón tay là một thao tác riêng. */
const drags = new Map();
const steerBy = deg => { if (!G.done) { G.sw = Math.max(-car.lock, Math.min(car.lock, G.sw + deg)); G.center = false; G.started = true; } };
const spot = (el, e) => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b]; };
// Tâm và bán trục của vô lăng trên màn hình
function wheelOn(el) {
  if (el !== glCv) { const b = el.getBoundingClientRect(); return { x:b.width/2, y:b.height/2, rx:b.width/2, ry:b.height/2 }; }
  const P = view.project, c = P?.(wheelPoint(car, 0, 0)), r = P?.(wheelPoint(car, RIM, 0)), t = P?.(wheelPoint(car, 0, RIM));
  return c && r && t && { x:c[0], y:c[1], rx:Math.abs(r[0]-c[0]), ry:Math.abs(t[1]-c[1]) };
}
function leverHit(x, y) {
  const k = view.project?.(leverKnob(car, G.gear)), c = wheelOn(glCv);
  return k && c && Math.hypot(x-k[0], y-k[1]) < Math.max(26, c.rx*0.42);
}
// Chạm vào gương hông trên xe
const mirrorHit = (x, y) => mirrorDefs().find(d => { const p = d.s && view.project?.(d.c); return p && Math.hypot(x-p[0], y-p[1]) < 44; });
// Chạm vào màn hình giữa khi đang hiện camera lùi
function screenHit(x, y) {
  if (G.gear !== "R" || !$("cbCam").checked) return false;
  const S = centerScreen(car), p = view.project?.(S.c), q = view.project?.([S.c[0], S.c[1] + S.hh, S.c[2] + S.hw]);
  return p && q && Math.abs(x-p[0]) < Math.max(24, Math.abs(q[0]-p[0])) && Math.abs(y-p[1]) < Math.max(18, Math.abs(q[1]-p[1]));
}
const angleAt = (w, x, y) => Math.atan2((y-w.y)/w.ry, (x-w.x)/w.rx)/D2R;
function grab(el, e) {
  const [x, y] = spot(el, e);
  // chạm bản đồ nhỏ = phóng to / thu nhỏ
  if (el === mapCv && e.pointerType === "touch" && $("stage").classList.contains("v-driver")) return { mode:"map" };
  if (e.button === 2) return { mode:"look", x:e.clientX, y:e.clientY };
  if (el === glCv && leverHit(x, y)) return { mode:"lever" };
  if (el === glCv && e.pointerType === "touch" && mirrorHit(x, y)) return { mode:"mirror", id:mirrorHit(x, y).id };
  if (el === glCv && screenHit(x, y)) return { mode:"screen" };
  const w = el !== mapCv && wheelOn(el), d = w && Math.hypot((x-w.x)/w.rx, (y-w.y)/w.ry);
  if (w && d < (e.pointerType === "touch" ? 1.3 : 1.1)) return { mode:"wheel", a:angleAt(w, x, y) };
  return e.pointerType === "touch" && el === glCv ? { mode:"look", x:e.clientX, y:e.clientY } : { mode:"none" };
}
function dragTo(el, e, d) {
  const [x, y] = spot(el, e);
  if (d.mode === "wheel") {
    const w = wheelOn(el); if (!w || Math.hypot((x-w.x)/w.rx, (y-w.y)/w.ry) < 0.2) return;   // sát tâm thì góc nhảy loạn
    const a = angleAt(w, x, y), step = ((a - d.a + 540) % 360) - 180;
    d.a = a; steerBy(step);
  } else if (d.mode === "lever") {
    const near = GEARS.map(g => { const k = view.project(leverKnob(car, g)); return [k ? Math.abs(k[1]-y) : Infinity, g]; }).sort((p, q) => p[0]-q[0])[0][1];
    // gạt lần lượt từng nấc như cần thật
    const i = GEARS.indexOf(G.gear), j = GEARS.indexOf(near);
    if (i !== j) shiftTo(GEARS[i + Math.sign(j-i)]);
  } else if (d.mode === "look") { dragView.yaw = Math.max(-2.6, Math.min(2.6, -(e.clientX-d.x)/220)); dragView.pitch = Math.max(-0.5, Math.min(0.5, (e.clientY-d.y)/350)); }
}
// Cảm ứng: chạm ô gương để tắt hoặc mở riêng ô đó; chạm gương thật trên xe cũng được. Ô "Gương phóng to" trong menu đổi cả hai
const flipMirror = id => { view.shut[id] = !view.shut[id]; $("cbInset").checked = !(view.shut.mL && view.shut.mR); };
for (const id of ["mL", "mR"]) $(id).onpointerdown = e => { e.preventDefault(); flipMirror(id); };
$("cam").onpointerdown = e => { e.preventDefault(); view.camBig = false; };      // chạm hình camera để thu về màn hình giữa
for (const el of [glCv, mapCv, wheelCv, padCv]) {
  el.style.touchAction = "none"; el.oncontextmenu = e => e.preventDefault();
  el.onpointerdown = e => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const d = grab(el, e); drags.set(e.pointerId, d);
    if (d.mode === "wheel") G.center = false;            // nắm lại vô lăng thì thôi tự trả lái
  };
  el.onpointermove = e => {
    const d = drags.get(e.pointerId); if (d) return dragTo(el, e, d);
    if (e.pointerType === "touch") return;
    const m = grab(el, { clientX:e.clientX, clientY:e.clientY, button:0 }).mode;
    el.style.cursor = m === "none" ? "default" : m === "screen" ? "pointer" : "grab";
  };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => {
    const drag = drags.get(e.pointerId), mode = drag?.mode;
    if (mode === "map" && e.type === "pointerup") document.body.classList.toggle("bigmap");
    if (mode === "mirror" && e.type === "pointerup") flipMirror(drag.id);
    if (mode === "screen" && e.type === "pointerup") view.camBig = !view.camBig;
    if (mode === "look") dragView.yaw = dragView.pitch = 0;
    // cảm ứng: nhấc ngón khỏi vô lăng thì vô lăng tự về 0. Chuột thì giữ nguyên góc, trả lái bằng Shift
    if (e.pointerType === "touch" && mode === "wheel") G.center = true;
    drags.delete(e.pointerId);
  };
}
}

export { initInput, dragView };
