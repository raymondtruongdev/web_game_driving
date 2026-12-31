import { startPose } from "./core/level.js";
import { CARS, D2R, ackermann } from "./core/vehicle.js";
import { initInput } from "./input.js";
import { courseRules } from "./levels/course/exam.js";
import { LEVELS } from "./levels/index.js";
import { renderHud } from "./render/hud.js";
import { renderMap } from "./render/map2d.js";
import { gl } from "./render3d/gl.js";
import { render3d } from "./render3d/renderer.js";
import { step } from "./simulation.js";
import { G, car, level, setSession, view } from "./state.js";
import { setRestart } from "./ui/banner.js";
import { $ } from "./ui/dom.js";
import { drawFaults } from "./ui/faults.js";
import { initGuide } from "./ui/guide.js";

// Khởi động: chọn bài, tạo phiên chơi, vòng lặp
LEVELS.forEach((l,i) => $("selLevel").add(new Option(l.name, i)));
const levelCache = {};
let speedKey;

// Ô chọn vị trí bắt đầu và ô đích: chỉ hiện với bài có nhiều lựa chọn; trả về [bắt đầu, đích] đang chọn
let choicesOf = null;
function fillChoices(key, def) {
  const start = $("selStart"), goal = $("selGoal");
  const fill = (sel, list) => { sel.replaceChildren(...(list || []).map(s => new Option(s.label, s.value))); sel.style.display = list ? "" : "none"; };
  if (choicesOf !== key) { choicesOf = key; fill(start, def.starts); goal.dataset.of = ""; }
  // Đích chỉ gồm những chỗ đi được từ vị trí bắt đầu đang chọn; đích cũ còn hợp lệ thì giữ nguyên
  const id = key + "|" + start.value;
  if (goal.dataset.of !== id) { const old = goal.value, list = def.goals?.filter(g => g.from.includes(start.value)); goal.dataset.of = id; fill(goal, list); if (list?.some(g => g.value === old)) goal.value = old; }
  return [start.value, goal.value];
}
function reset() {
  const spec = CARS.sedan, key = $("selLevel").value, def = LEVELS[key];
  const [from, to] = fillChoices(key, def), id = [key, from, to].join("|");
  const lv = levelCache[id] || (levelCache[id] = def.build(spec, from || undefined, to || undefined));
  lv.rules = def.rules;
  if (key !== speedKey) { $("speed").value = lv.course ? 10 : 4; $("speedVal").textContent = $("speed").value; speedKey = key; }
  setSession(lv, spec, { p:startPose(lv, spec), sw:0, v:0, dir:1, gear:"P", t:0, started:false, hits:0, lineHits:0, onLine:false, blocked:0,
    score:100, done:false, trail:[], shifts:0, faults:{}, log:[], pause:null, msg:"", msgT:0, x:null, kerb:false, z:0, pitch:0 });
  lv.rules?.init(lv);
  G.x = lv.rules ? lv.rules.newState() : null;
  const stages = lv.rules?.stages || [], sel = $("selStage"), stage = +sel.value;
  sel.style.display = stages.length ? "" : "none";
  $("hint").innerHTML = `<b>Kích thước:</b> ${level.info}<br><br><b>Gợi ý:</b> ${level.hint}<br><br><span class="t"><b>Điều khiển:</b> kéo xoay tròn vô lăng, nhấc ngón tay là vô lăng tự trả về 0 · chọn số P R N D rồi giữ GA; nhả GA xe trôi chậm dần, PHANH để dừng nhanh · vuốt trên khung lái để nhìn quanh · chạm ô gương để tắt / mở · vào số R thì hiện camera lùi, chạm hình để thu nhỏ, tắt hẳn trong ☰ · chạm bản đồ để phóng to · chạm dòng tên bài để xem hướng dẫn<br><br></span><span class="k"><b>Chuột:</b> kéo <b>trái</b> trên vô lăng để xoay · kéo <b>phải</b> để đổi góc nhìn<br><br><b>Phím:</b> W tiến · S lùi (hoặc ↑ ↓) · ← → xoay vô lăng · <b>Shift</b> trả lái thẳng về 0 · giữ C đánh lái chậm · Space phanh (nhả ga thì xe chỉ trôi chậm dần) · V đổi góc nhìn<br><b>Vô lăng:</b> nắm vành vô lăng (trong buồng lái, bảng bên phải hoặc góc màn hình) rồi kéo xoay tròn như thật.<br><b>Cần số:</b> kéo cần trong buồng lái hoặc bấm P R N D; bàn đạp GA chạy theo số đang cài. W / S tự gạt số D / R.<br>Giữ <b>Q / E</b> (hoặc <b>1 / 2</b>) liếc gương trái/phải · <b>A / D</b> (hoặc <b>4 / 5</b>) liếc ngang vai trái/phải · <b>Z</b> (hoặc <b>3</b>) quay đầu nhìn sau · <b>M</b> phóng to gương · <b>K</b> bật / tắt camera lùi (hiện khi vào số R)<br><b>,</b> / <b>.</b> xi nhan trái/phải<br><br></span>
    <b>Xe:</b> dài ${car.L} m, rộng ${car.W} m, chiều dài cơ sở ${car.wb} m, vệt bánh ${car.tr} m, bán kính quay ${car.turn} m, vô lăng ±${car.lock}° (1,5 vòng mỗi bên), bánh trước tối đa ≈ ${ackermann(car,car.dmax).map(a=>Math.round(a/D2R)).reverse().join("°/")}° (trong/ngoài).`;
  $("banner").style.display = "none";
  if (lv.rules && stage > 1) lv.rules.jumpTo(stage);
}

// Nhóm nút .seg thay cho <select> ẩn bên trong nó: bấm nút thì đổi <select>, <select> đổi thì sáng nút tương ứng
function syncSegs() {
  document.querySelectorAll(".seg").forEach(s => { const v = s.querySelector("select").value; s.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); });
}
document.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
  const sel = b.parentElement.querySelector("select"); b.blur();
  if (sel.value !== b.dataset.v) { sel.value = b.dataset.v; sel.dispatchEvent(new Event("change", { bubbles:true })); }
});
// Bảng Tùy chọn: bấm ra ngoài hoặc Esc để đóng
const optsBox = $("btnOpts").parentElement, setOpts = on => { optsBox.classList.toggle("open", on); $("btnOpts").setAttribute("aria-expanded", on); };
$("btnOpts").onclick = e => { e.currentTarget.blur(); setOpts(!optsBox.classList.contains("open")); };
addEventListener("pointerdown", e => { if (!optsBox.contains(e.target)) setOpts(false); }, true);
addEventListener("keydown", e => { if (e.key === "Escape") setOpts(false); });

function drawTaskPanel() {
  drawFaults(); if (level.rules) level.rules.drawTask();
}

setRestart(reset);
// Cảm ứng: gương thật trên khung hình quá nhỏ để căn vỉa hè nên phóng to sẵn hai gương hông
const shutMirrors = () => { view.shut.mL = view.shut.mR = !$("cbInset").checked; };
$("cbInset").addEventListener("change", shutMirrors);
const touchBox = $("cbTouch"), setTouch = () => { document.body.classList.toggle("touch", touchBox.checked); $("cbInset").checked = touchBox.checked; shutMirrors(); $("btnOpts").parentElement.classList.remove("open"); };
touchBox.checked = matchMedia("(pointer:coarse)").matches; touchBox.onchange = setTouch; setTouch();
// Điện thoại: thanh công cụ thu vào nút ☰, chọn xong thì tự đóng
const setMenu = on => { document.body.classList.toggle("menu", on); $("btnMenu").setAttribute("aria-expanded", on); };
$("btnMenu").onclick = () => setMenu(!document.body.classList.contains("menu"));
// Còn ô phải chọn tiếp (vị trí bắt đầu, ô đích, bài bắt đầu) thì giữ menu mở, bấm "Xong" để đóng
const more = { selLevel:d => d.starts || d.goals || d.rules?.stages, selStart:d => d.goals };
for (const id of ["selView", "selLevel", "selStart", "selGoal", "selStage", "selMode"]) $(id).addEventListener("change", () => { if (!more[id]?.(LEVELS[$("selLevel").value])) setMenu(false); });
for (const id of ["btnReset", "btnGuide", "btnDone"]) $(id).addEventListener("click", () => setMenu(false));
const root = document.documentElement;
$("btnFull").style.display = root.requestFullscreen ? "" : "none";
$("btnFull").onclick = async () => {
  try {
    if (document.fullscreenElement) return await document.exitFullscreen();
    await root.requestFullscreen({ navigationUI:"hide" }); await screen.orientation.lock("landscape");
  } catch (e) {}                                     // máy không cho khoá xoay thì vẫn giữ toàn màn hình
};
initInput(reset); initGuide();
["selLevel","selStart","selGoal","selMode","selStage"].forEach(id => $(id).onchange = e => { e.target.blur(); syncSegs(); reset(); });
$("btnReset").onclick = e => { e.target.blur(); reset(); };
$("speed").oninput = e => $("speedVal").textContent = e.target.value;
courseRules.stages.forEach(s => $("selStage").add(new Option(s.label, s.value)));
$("task").onpointerdown = e => {
  const b = e.target.closest("button");
  if (b) { e.preventDefault(); level.rules.action(b.dataset.act); }
  else if (e.target.closest(".head")) document.body.classList.toggle("help");      // cảm ứng: chạm dòng tên bài để xem hướng dẫn
};
$("selView").onchange = e => { e.target.blur(); $("stage").className = "v-" + e.target.value; syncSegs(); };
$("selView").value = gl ? "driver" : "top"; $("stage").className = "v-" + $("selView").value; syncSegs();

let prev = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(0.1, (now - prev)/1000); prev = now;
  while (acc >= 1/120) { step(1/120); acc -= 1/120; }
  renderMap(); drawTaskPanel(); renderHud(); if (gl) render3d(now); requestAnimationFrame(loop);
}
// Mở thẳng một bài từ đường dẫn: ?bai=<số thứ tự trong danh sách bài tập> hoặc ?chang=<bài 1..11 của sa hình>
const query = new URLSearchParams(location.search);
for (const [name, id] of [["bai", "selLevel"], ["chang", "selStage"]]) {
  const el = $(id), v = query.get(name);
  if ([...el.options].some(o => o.value === v)) el.value = v;
}
// ?tu=<vị trí bắt đầu>, ví dụ ?bai=5&tu=trai; ?vao=<ô đích>, ví dụ ?bai=3&tu=phai&vao=o8
const def0 = LEVELS[$("selLevel").value]; fillChoices($("selLevel").value, def0);
if (def0.starts?.some(s => s.value === query.get("tu"))) $("selStart").value = query.get("tu");
fillChoices($("selLevel").value, def0);
if (def0.goals?.some(s => s.value === query.get("vao") && s.from.includes($("selStart").value))) $("selGoal").value = query.get("vao");
reset(); requestAnimationFrame(loop);
