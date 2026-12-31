import { G, level } from "../state.js";
import { beep } from "./audio.js";
import { $ } from "./dom.js";

// Đếm lỗi ở các bài tập lẻ (bài thi sa hình có luật riêng trong levels/course/exam.js)
const KINDS = {
  car:{ label:"Va chạm xe khác", short:"Va xe" },
  wall:{ label:"Va chạm tường, vật cản", short:"Va vật cản" },
  kerb:{ label:"Bánh leo vỉa hè", short:"Leo vỉa" },
  line:{ label:"Bánh đè vạch", short:"Đè vạch" },
};
// Chỉ kê những lỗi có thể gặp ở bài đang chơi
const kindsOf = L => Object.keys(KINDS).filter(k => k === "car" ? L.cars.length : k === "wall" || (k === "kerb" ? L.region : L.region || L.touch.length));
const clock = t => `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2, "0")}`;
const total = () => Object.values(G.faults || {}).reduce((a, b) => a + b, 0);

function addFault(kind, text) {
  const f = G.faults ||= {}; f[kind] = (f[kind] || 0) + 1;
  (G.log ||= []).push(`${clock(G.t)} · ${text}`);
  G.msg = `${text} · lần ${f[kind]}`; G.msgT = 2.5;
  beep(kind === "line" ? 440 : 220, 0.25);
}
const row = (k, name) => { const n = G.faults?.[k] || 0; return `<span class="${n ? "bad" : ""}">${KINDS[k][name]} <b>${n}</b></span>`; };
const put = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } };

// Bảng bên phải (máy tính) và dòng đếm trên khung lái (cảm ứng); vừa mắc lỗi thì báo vài giây
function drawFaults() {
  const box = $("faults"), task = $("task"), on = !level.rules;
  box.style.display = on ? "" : "none"; task.classList.toggle("ex", on);
  if (!on) return;
  const kinds = kindsOf(level);
  put(box, `<small>Lỗi đã mắc</small>${kinds.map(k => row(k, "label")).join("")}`);
  task.style.display = "block";
  put(task, `<div class="info"><div class="head">${clock(G.t)} · ${kinds.map(k => row(k, "short")).join(" · ")}</div>${G.msgT > 0 && !G.done ? `<div class="msg">${G.msg}</div>` : ""}</div>`);
}

export { KINDS, clock, kindsOf, addFault, total, drawFaults };
