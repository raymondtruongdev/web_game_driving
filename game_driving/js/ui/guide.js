import { keys, view } from "../state.js";
import { $ } from "./dom.js";

/* Cửa sổ Hướng dẫn: hình bàn phím, chuột và màn hình cảm ứng tự vẽ bằng SVG, mỗi phím có đường kéo ra nhãn bên ngoài.
   Đổi phím trong input.js thì sửa bảng KEYS ở đây. */
const GROUPS = { drive:["Lái xe", "#35c46f"], look:["Quan sát", "#4aa8ff"], show:["Hiển thị", "#e6b93a"], exam:["Chỉ dùng ở bài thi sa hình", "#ff8a5c"] };
const U = 52, X0 = 236, Y0 = 104, W = 1440;
// Hàng phím: [mã phím, chữ trên phím, bề rộng (đơn vị phím)]
const r = (codes, names) => codes.map((c, i) => [c, names[i], 1]);
const letters = s => r([...s].map(c => "Key" + c), [...s]);
const ROWS = [
  [["Backquote","",1], ...r([1,2,3,4,5,6,7,8,9,0].map(n => "Digit" + n), "1234567890"), ["Minus","",1], ["Equal","",1], ["Backspace","",2]],
  [["Tab","",1.5], ...letters("QWERTYUIOP"), ["BracketLeft","",1], ["BracketRight","",1], ["Backslash","",1.5]],
  [["CapsLock","",1.75], ...letters("ASDFGHJKL"), ["Semicolon","",1], ["Quote","",1], ["Enter","Enter",2.25]],
  [["ShiftLeft","Shift",2.25], ...letters("ZXCVBNM"), ["Comma",",",1], ["Period",".",1], ["Slash","?",1], ["ShiftRight","Shift",2.75]],
  [["ControlLeft","",1.25], ["MetaLeft","",1.25], ["AltLeft","",1.25], ["Space","Phím cách (Space)",6.25], ["AltRight","",1.25], ["MetaRight","",1.25], ["ContextMenu","",1.25], ["ControlRight","",1.25]],
];
const pos = {};                                       // mã phím -> hình chữ nhật
ROWS.forEach((row, j) => { let x = 0; for (const [c, t, w] of row) { pos[c] = { x:X0 + x*U, y:Y0 + j*U, w:w*U - 5, h:U - 5, t }; x += w; } });
[["ArrowUp","↑",1,3], ["ArrowLeft","←",0,4], ["ArrowDown","↓",1,4], ["ArrowRight","→",2,4]].forEach(([c, t, i, j]) => pos[c] = { x:X0 + (15.4+i)*U, y:Y0 + j*U, w:U - 5, h:U - 5, t });

// Nhãn: phía nào của bàn phím, nhóm, các phím, các dòng chữ
const KEYS = [
  { at:"top", g:"look", k:["KeyQ"], t:["Liếc gương", "trái"] }, { at:"top", g:"drive", k:["KeyW"], t:["Tiến", "(tự vào số D)"] },
  { at:"top", g:"look", k:["KeyE"], t:["Liếc gương", "phải"] }, { at:"top", g:"drive", k:["KeyR"], t:["Làm lại bài"] },
  { at:"top", g:"show", k:["KeyT"], t:["Hiện vệt bánh"] }, { at:"top", g:"exam", k:["KeyO"], t:["Xem bản đồ", "toàn sân"] },
  { at:"bottom", g:"look", k:["KeyA"], t:["Nhìn ngang", "vai trái"] }, { at:"bottom", g:"look", k:["KeyZ"], t:["Quay đầu", "nhìn sau"] },
  { at:"bottom", g:"drive", k:["KeyS"], t:["Lùi", "(tự vào số R)"] }, { at:"bottom", g:"look", k:["KeyD"], t:["Nhìn ngang", "vai phải"] },
  { at:"bottom", g:"drive", k:["KeyC"], t:["Giữ để đánh", "lái chậm"] }, { at:"bottom", g:"show", k:["KeyV"], t:["Đổi góc nhìn"] },
  { at:"bottom", g:"show", k:["KeyG"], t:["Quỹ đạo", "dự đoán"] }, { at:"bottom", g:"exam", k:["KeyB"], t:["Dây an toàn"] },
  { at:"bottom", g:"exam", k:["KeyH"], t:["Đèn khẩn cấp"] }, { at:"bottom", g:"drive", k:["Space"], x:8, t:["PHANH"] },
  { at:"bottom", g:"look", k:["KeyM"], t:["Phóng to", "gương"] }, { at:"bottom", g:"look", k:["KeyK"], t:["Bật, tắt", "camera lùi"] },
  { at:"bottom", g:"exam", k:["Comma", "Period"], t:["Xi nhan", "trái, phải"] },
  { at:"bottom", g:"show", k:["Slash"], t:["Mở, đóng", "hướng dẫn"] },
  { at:"left", g:"drive", k:["ShiftLeft"], t:["Trả vô lăng", "thẳng về 0"] },
  { at:"right", g:"exam", k:["Enter"], t:["Nhận lệnh", "xuất phát"], y:-42 }, { at:"right", g:"drive", k:["ArrowUp"], t:["Tiến, lùi"], y:-14 }, { at:"right", g:"drive", k:["ArrowRight"], t:["Xoay vô lăng", "trái, phải"], y:0 },
];
const SAME = { ShiftRight:"drive", ArrowLeft:"drive", ArrowDown:"drive", Digit1:"look", Digit2:"look", Digit3:"look", Digit4:"look", Digit5:"look" };      // phím có tác dụng nhưng không cần nhãn riêng
const NAME = { KeyO:"O", Space:"Space", Comma:", và .", ShiftLeft:"Shift", ArrowUp:"↑ ↓", ArrowRight:"← →" };
const colour = g => GROUPS[g][1];
const text = (x, y, lines, anchor, head, col, size = 15) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"><tspan x="${x}" fill="${col}" font-weight="700">${head}</tspan>${lines.map(l => `<tspan x="${x}" dy="${size*1.2}">${l}</tspan>`).join("")}</text>`;
const line = (pts, col) => `<polyline points="${pts.map(p => p.join()).join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
const dot = (x, y, col) => `<circle cx="${x}" cy="${y}" r="4" fill="${col}"/>`;

function keyboard() {
  const kb = Object.values(pos), bottom = Y0 + 5*U, group = { ...SAME }; KEYS.forEach(c => c.k.forEach(k => group[k] = c.g));
  let lines = "", labels = "";
  const mid = c => c.x ? X0 + c.x*U : pos[c.k[0]].x + pos[c.k[0]].w/2, wrap = (c, s) => `<g data-for="${c.k.join(" ")}">${s}</g>`;
  // Hàng nhãn trên và dưới chia đều theo đúng thứ tự phím nên các đường kéo không cắt nhau. Đường đi luồn dưới các phím khác
  for (const [side, x0, x1] of [["top", 300, 1010], ["bottom", 62, 1378]]) {
    const list = KEYS.filter(c => c.at === side).sort((a, b) => mid(a) - mid(b));
    list.forEach((c, i) => { const col = colour(c.g), x = mid(c), p = pos[c.k[0]], lx = x0 + (x1-x0)*i/(list.length-1);
      if (side === "top") { lines += line([[x, p.y], [x, Y0-10], [lx, Y0-34], [lx, Y0-42]], col); labels += wrap(c, text(lx, Y0 - 50 - 18*c.t.length, c.t, "middle", NAME[c.k[0]] || p.t, col)); }
      else {
        const q = c.k[1] && pos[c.k[1]], y0 = p.y + p.h;
        if (q) lines += line([[q.x+q.w/2, y0], [q.x+q.w/2, bottom+8], [x, bottom+8]], col);
        lines += line([[x, y0], [x, bottom+8], [lx, bottom+52], [lx, bottom+60]], col); labels += wrap(c, text(lx, bottom+77, c.t, "middle", NAME[c.k[0]] || p.t, col)); } });
  }
  for (const c of KEYS) { const p = pos[c.k[0]], col = colour(c.g), y = p.y + p.h/2;
    if (c.at === "left") { lines += line([[p.x, y], [168, y]], col); labels += wrap(c, text(158, y-14, c.t, "end", NAME[c.k[0]], col)); }
    if (c.at === "right") { const lx = X0 + 19.1*U, ly = y + c.y; lines += line([[p.x+p.w, y], [p.x+p.w+10, y], [lx-16, ly], [lx-6, ly]], col); labels += wrap(c, text(lx, ly - 5, c.t, "start", NAME[c.k[0]] || p.t, col)); } }
  const caps = Object.entries(pos).map(([code, p]) => { const g = group[code], col = g && colour(g);
    return `<g data-k="${code}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="7" fill="${g ? "#20303a" : "#20242c"}" stroke="${col || "#343b47"}" stroke-width="${g ? 2 : 1}"/>${g ? `<text x="${p.x+p.w/2}" y="${p.y+p.h/2+6}" text-anchor="middle" font-size="17" font-weight="700">${p.t}</text>` : ""}</g>`; }).join("");
  return `<rect x="${X0-14}" y="${Y0-14}" width="${15*U+23}" height="${5*U+23}" rx="14" fill="#14171c" stroke="#3b4350"/>${lines}${caps}${labels}`;
}

// Con chuột: thân bầu, hai nút, con lăn; nhãn hai bên
function mouse(x, y) {
  const L = colour("drive"), R = colour("look"), S = colour("show"), left = [[y+34, L, "Giữ trái trên vô lăng", ["rồi kéo xoay tròn để đánh lái"]], [y+100, L, "Giữ trái trên cần số", ["rồi kéo để gạt P, R, N, D"]], [y+166, S, "Bấm trái vào màn hình giữa", ["khi đang ở số R: phóng to, thu nhỏ camera lùi"]]];
  const calls = left.map(([ly, c, h, t], i) => line([[x-34, y+46+i*16], [x-110, y+46+i*16], [x-150, ly], [x-168, ly]], c) + dot(x-34, y+46+i*16, c) + text(x-178, ly-3, t, "end", h, c)).join("");
  return `<path d="M${x-70} ${y+92} C${x-72} ${y+20} ${x-44} ${y} ${x} ${y} C${x+44} ${y} ${x+72} ${y+20} ${x+70} ${y+92} L${x+66} ${y+150} C${x+62} ${y+200} ${x+34} ${y+218} ${x} ${y+218} C${x-34} ${y+218} ${x-62} ${y+200} ${x-66} ${y+150} Z" fill="#20303a" stroke="#6b7686" stroke-width="2.5" fill-opacity=".55"/>
    <path d="M${x} ${y} V${y+92} M${x-70} ${y+92} Q${x} ${y+106} ${x+70} ${y+92}" fill="none" stroke="#6b7686" stroke-width="2"/><rect x="${x-8}" y="${y+28}" width="16" height="38" rx="8" fill="#14171c" stroke="#6b7686" stroke-width="2"/>
    <text x="${x-38}" y="${y+34}" text-anchor="middle" font-size="14" font-weight="700">Trái</text><text x="${x+38}" y="${y+34}" text-anchor="middle" font-size="14" font-weight="700">Phải</text>`
    + calls + line([[x+38, y+56], [x+120, y+56], [x+150, y+44], [x+168, y+44]], R) + dot(x+38, y+56, R) + text(x+178, y+40, ["để nhìn quanh trong xe,", "nhả ra thì nhìn thẳng lại"], "start", "Giữ phải rồi kéo", R);
}
const pcSvg = () => { const y = Y0 + 5*U + 140; return `<svg viewBox="0 0 ${W} ${y+232}" role="img" aria-label="Các phím và nút chuột">${keyboard()}${mouse(640, y)}
  ${text(1010, y+120, ["dùng thay Q, E, Z, A, D", "khi đang bật bộ gõ tiếng Việt"], "start", "Phím 1, 2, 3, 4, 5", colour("look"))}</svg>`; };

// Màn hình điện thoại cầm dọc, các nút đặt gần đúng chỗ trong game
function touchSvg() {
  const C = Object.fromEntries(Object.keys(GROUPS).map(g => [g, colour(g)])), box = (x, y, w, h, t, c, r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#20303a" stroke="${c}" stroke-width="1.6"/><text x="${x+w/2}" y="${y+h/2+4}" text-anchor="middle" font-size="10" font-weight="700">${t}</text>`;
  const call = (side, from, y, c, h, t) => { const x = side === "l" ? 104 : 316; return line([from, [side === "l" ? 118 : 302, y], [x, y]], c) + dot(...from, c) + text(side === "l" ? 100 : 320, y - 2, t, side === "l" ? "end" : "start", h, c, 11.5); };
  return `<svg viewBox="0 0 420 520" class="phone" role="img" aria-label="Các nút trên màn hình cảm ứng"><rect x="124" y="8" width="172" height="504" rx="18" fill="#0d0f13" stroke="#6b7686" stroke-width="2.5"/>
    <rect x="132" y="18" width="156" height="150" rx="8" fill="#26405c"/><path d="M132 168 V120 L190 96 H230 L288 120 V168 Z" fill="#3a3f48"/>
    ${box(136, 22, 44, 40, "Bản đồ", C.show)}${box(238, 22, 21, 18, "⛶", C.show)}${box(263, 22, 21, 18, "☰", C.show)}${box(136, 124, 44, 36, "Gương", C.look)}${box(240, 124, 44, 36, "Gương", C.look)}
    ${box(134, 180, 152, 18, "tên bài, điểm", C.show)}${box(134, 300, 35, 24, "Dây", C.exam)}${box(173, 300, 35, 24, "◀", C.exam)}${box(212, 300, 35, 24, "⚠", C.exam)}${box(251, 300, 35, 24, "▶", C.exam)}
    <circle cx="170" cy="420" r="33" fill="#20303a" stroke="${C.drive}" stroke-width="6"/><path d="M140 420 H200 M170 420 V450" stroke="${C.drive}" stroke-width="4"/>
    ${["P","R","N","D"].map((t, i) => box(210, 356+i*29, 20, 25, t, C.drive)).join("")}${box(235, 400, 24, 70, "", C.drive)}${box(263, 376, 24, 94, "GA", C.drive)}<text x="247" y="439" text-anchor="middle" font-size="7.5" font-weight="700">PHANH</text>
    ${call("l", [136, 42], 40, C.show, "Bản đồ", ["chạm để phóng to"])}${call("l", [136, 142], 122, C.look, "Hai gương", ["chạm ô gương để", "tắt, chạm lại", "để mở"])}${call("l", [134, 312], 262, C.exam, "Dây an toàn", ["◀ ▶ xi nhan", "⚠ đèn khẩn cấp", "(bài sa hình)"])}${call("l", [140, 420], 404, C.drive, "Vô lăng", ["kéo xoay tròn,", "nhấc ngón tay", "là tự về 0"])}
    ${call("r", [284, 31], 34, C.show, "☰ Cài đặt", ["chọn bài, bật tắt", "⛶ toàn màn hình"])}${call("r", [262, 90], 102, C.look, "Khung lái", ["vuốt để nhìn", "quanh"])}${call("r", [286, 189], 192, C.show, "Dòng tên bài", ["ở bài sa hình:", "chạm để xem", "hướng dẫn bài"])}${call("r", [230, 368], 322, C.drive, "P R N D", ["chạm để chọn số"])}${call("r", [287, 420], 404, C.drive, "GA, PHANH", ["giữ GA để chạy,", "PHANH để dừng"])}</svg>`;
}

let tab = null;
function render() {
  const g = $("guide"), touch = tab === "touch";
  g.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Hướng dẫn điều khiển"><div class="top"><h2>Hướng dẫn điều khiển</h2>
    <div class="tabs"><button data-tab="pc" class="${touch ? "" : "on"}">Bàn phím và chuột</button><button data-tab="touch" class="${touch ? "on" : ""}">Cảm ứng</button></div><button id="guideX" aria-label="Đóng">✕</button></div>
    <div class="legend">${Object.values(GROUPS).map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}${touch ? "" : '<span class="try">Bấm thử một phím để xem nó sáng lên · Esc để đóng</span>'}</div>
    <div class="pic">${touch ? touchSvg() : pcSvg()}</div></div>`;
  g.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
  $("guideX").onclick = closeGuide;
}
function openGuide() {
  tab = document.body.classList.contains("touch") ? "touch" : "pc";
  Object.keys(keys).forEach(k => keys[k] = false); view.guide = true;          // game tạm dừng khi cửa sổ mở
  render(); $("guide").style.display = "grid";
}
function closeGuide() { view.guide = false; $("guide").style.display = "none"; }
// Phím bấm khi cửa sổ đang mở: chỉ làm sáng phím và nhãn, không điều khiển xe
function guideKey(code, down) {
  if (down && (code === "Escape" || code === "Slash")) return closeGuide();
  $("guide").querySelectorAll(`[data-k="${code}"], [data-for~="${code}"]`).forEach(el => el.classList.toggle("hit", down));
}
function initGuide() { $("btnGuide").onclick = e => { e.target.blur(); openGuide(); }; $("guide").onpointerdown = e => { if (e.target === $("guide")) closeGuide(); }; }

export { initGuide, openGuide, guideKey };
