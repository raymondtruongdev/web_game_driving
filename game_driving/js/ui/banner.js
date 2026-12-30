import { G } from "../state.js";
import { $ } from "./dom.js";

// Bảng kết quả khi kết thúc bài
let onRestart = () => {};
const setRestart = fn => onRestart = fn;
function finish(ok, msg) {
  G.done = true; G.v = 0;
  const exam = $("selMode").value === "exam";
  const b = $("banner");
  b.style.display = "block"; b.style.background = ok ? "#1f7a45" : "#a8332d";
  const detail = `${Math.round(G.t)} giây · đổi số ${G.shifts} lần · va chạm ${G.hits} · đè vạch ${G.lineHits}` + (exam ? ` · <b>${G.score}/100 điểm</b>` : "");
  const log = G.x && G.x.log.length ? `<ul>${G.x.log.map(l => `<li>${l}</li>`).join("")}</ul>` : "";
  b.innerHTML = `${msg}<br><small>${detail}</small>${log}<br><button id="again">Làm lại<span class="k"> (R)</span></button>`;
  $("again").onclick = () => onRestart();
}

export { onRestart, setRestart, finish };
