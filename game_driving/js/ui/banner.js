import { G, level } from "../state.js";
import { $ } from "./dom.js";
import { KINDS, clock, kindsOf, total } from "./faults.js";

// Bảng lớn giữa màn hình: kết quả khi xong bài, hoặc thông báo lỗi loại trực tiếp giữa bài thi
let onRestart = () => {};
const setRestart = fn => onRestart = fn;
const show = (tone, html) => { const b = $("banner"); b.style.display = "grid"; b.innerHTML = `<div class="card ${tone}">${html}</div>`; };
const duration = t => { const s = Math.round(t), m = Math.floor(s/60); return m ? `${m} phút ${s%60} giây` : `${s} giây`; };
// tiles: [nhãn, giá trị, "bad" nếu cần tô đỏ]
const tiles = list => `<div class="tiles">${list.map(([k, v, c = ""]) => `<div class="${c}"><small>${k}</small><b>${v}</b></div>`).join("")}</div>`;
const items = (head, list) => list.length ? `<h3>${head}</h3><ul>${list.map(l => `<li>${l}</li>`).join("")}</ul>` : "";
const AGAIN = '<button id="again">Làm lại<span class="k"> (R)</span></button>';

function finish(ok, msg) {
  G.done = true; G.v = 0; G.pause = null; G.result = msg;
  const exam = $("selMode").value === "exam", x = G.x, bad = n => n ? "bad" : "";
  let body;
  if (level.rules) {
    const lost = 100 - G.score, minus = x.faults.filter(f => f.pts), out = x.faults.filter(f => !f.pts), line = f => `<span>${clock(f.t)}</span> Bài ${f.ex}: ${f.why}${f.pts ? ` <b>−${f.pts}</b>` : ""}`;
    body = tiles([["Tổng điểm trừ", lost ? `−${lost}` : "0", bad(lost)], ["Số lần bị loại trực tiếp", out.length, bad(out.length)], ["Điểm còn lại", `${Math.max(0, G.score)}/100`, G.score < 80 ? "bad" : ""], ["Thời gian", duration(G.t)]])
      + items(`Lỗi bị loại trực tiếp (${out.length})`, out.map(line)) + items(`Lỗi bị trừ điểm (${minus.length})`, minus.map(line)) + (x.faults.length ? "" : "<p>Không mắc lỗi nào.</p>");
  } else {
    body = `<div class="time"><small>${ok ? "Thời gian hoàn thành" : "Thời gian đã lái"}</small><b>${duration(G.t)}</b></div>`
      + tiles([...kindsOf(level).map(k => [KINDS[k].label, G.faults?.[k] || 0, bad(G.faults?.[k])]), ["Số lần đổi số", G.shifts], ...(exam ? [["Điểm", `${Math.max(0, G.score)}/100`, G.score < 80 ? "bad" : ""]] : [])])
      + (total() ? items("Các lỗi đã mắc", (G.log || []).map(l => l)) : "<p>Không mắc lỗi nào.</p>");
  }
  show(ok ? "ok" : "no", `<h2>${msg}</h2>${body}<div class="act">${AGAIN}</div>`);
  $("again").onclick = () => onRestart();
}
// Tạm dừng bài thi (đồng hồ cũng dừng) và báo lỗi. Nhiều lỗi cùng lúc thì gộp vào một bảng
function pause(head, why) {
  G.v = 0; (G.pause ||= []).push([head, why]);
  show("warn", G.pause.map(([h, w]) => `<h2>${h}</h2><p class="why">${w}</p>`).join("")
    + `<p>Bài thi đang tạm dừng, đồng hồ không chạy. Bạn có thể tiếp tục để luyện hết các bài; lỗi này được tính vào bảng tổng kết.</p>
    <div class="act"><button id="goOn" class="main">Tiếp tục<span class="k"> (Enter)</span></button><button id="stop">Dừng, xem tổng kết</button></div>`);
  $("goOn").onclick = resume;
  $("stop").onclick = () => finish(false, "❌ KHÔNG ĐẠT");
}
function resume() { if (G.pause) { G.pause = null; $("banner").style.display = "none"; } }

export { onRestart, setRestart, finish, pause, resume };
