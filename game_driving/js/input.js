import { wheelCv } from "./render/hud.js";
import { mapCv } from "./render/map2d.js";
import { glCv } from "./render3d/gl.js";
import { G, car, keys, level, view } from "./state.js";
import { $ } from "./ui/dom.js";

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
  if (/^(Arrow|Space)/.test(e.code)) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); }
  // Bộ gõ tiếng Việt thay phím bằng ký tự có dấu (aa → â, dd → đ, w → ư): bỏ qua và nhắc người chơi
  if (e.isComposing || (e.key.length === 1 && e.key.charCodeAt(0) > 127)) { warnIME(); return; }
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === "KeyR") onReset();
  if (e.code === "KeyG") $("cbPath").click();
  if (e.code === "KeyT") $("cbTrail").click();
  const act = { KeyB:"belt", KeyZ:"left", KeyX:"right", KeyH:"haz", Enter:"cmd", NumpadEnter:"cmd" }[e.code];
  if (act) { e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); level.rules?.action(act); }
  if (e.code === "KeyO") view.overview = !view.overview;
  if (e.code === "KeyM") $("cbInset").click();
  if (e.code === "KeyV") { const v = $("selView"); v.selectedIndex = (v.selectedIndex+1) % 3; v.onchange({ target:v }); }
});
addEventListener("keyup", e => keys[e.code] = false);
addEventListener("blur", () => Object.keys(keys).forEach(k => keys[k] = false));
document.querySelectorAll("#touch button").forEach(b => {
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[b.dataset.k] = true; };
  b.onpointerup = b.onpointercancel = () => keys[b.dataset.k] = false;
});
/* Chuột: kéo trái = xoay vô lăng (ngang), kéo phải = đổi góc nhìn */
let drag = null;
const endDrag = () => { drag = null; dragView.yaw = 0; dragView.pitch = 0; };
for (const el of [glCv, mapCv, wheelCv]) {
  el.style.touchAction = "none"; el.style.cursor = "ew-resize";
  el.oncontextmenu = e => e.preventDefault();
  el.onpointerdown = e => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    drag = { steer:e.button === 0, x:e.clientX, y:e.clientY, sw:G.sw };
  };
  el.onpointermove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.steer) {
      dragView.yaw = Math.max(-2.6, Math.min(2.6, -dx/220));
      dragView.pitch = Math.max(-0.5, Math.min(0.5, dy/350));
    } else if (!G.done) {
      // cộng dồn theo từng bước để đảo chiều ở cuối hành trình có tác dụng ngay
      G.sw = Math.max(-car.lock, Math.min(car.lock, G.sw + (e.clientX - drag.x)*(e.shiftKey ? 0.4 : 1)));   // độ vô lăng trên mỗi pixel
      drag.x = e.clientX; G.started = true;
    }
  };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = endDrag;
}
}

export { initInput, dragView };
