import { EX } from "../levels/course/names.js";
import { gl, tex } from "./gl.js";
import { G, car } from "../state.js";

function canvasTex(name, w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension("EXT_texture_filter_anisotropic");
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  tex[name] = t; t.canvas = c;
}
function liveTex(name, source) {
  const t = tex[name] || (tex[name] = gl.createTexture());
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function speckle(c, w, h, base, count, lo, hi, size) {
  c.fillStyle = `rgb(${base})`; c.fillRect(0,0,w,h);
  for (let i = 0; i < count; i++) { const v = lo + Math.random()*(hi-lo); c.fillStyle = `rgba(${v>0?"255,255,255":"0,0,0"},${Math.abs(v)})`;
    const s = 1 + Math.random()*size; c.fillRect(Math.random()*w, Math.random()*h, s, s); }
}
function makeTextures() {
  canvasTex("white", 4, 4, c => { c.fillStyle = "#fff"; c.fillRect(0,0,4,4); });
  canvasTex("asphalt", 512, 512, (c,w,h) => { speckle(c,w,h,"112,115,121",20000,-0.18,0.14,2.5); speckle2(c,w,h,40,26,0.05); });
  canvasTex("grass", 512, 512, (c,w,h) => { speckle(c,w,h,"96,128,62",30000,-0.3,0.18,3); speckle2(c,w,h,60,40,0.1); });
  canvasTex("concrete", 256, 256, (c,w,h) => speckle(c,w,h,"232,232,230",7000,-0.14,0.2,3));
  canvasTex("leather", 256, 256, (c,w,h) => speckle(c,w,h,"226,226,230",9000,-0.2,0.2,2));
  canvasTex("leaf", 256, 256, (c,w,h) => { speckle(c,w,h,"78,120,52",1500,-0.3,0.2,9);
    for (let i = 0; i < 1400; i++) { c.fillStyle = `hsl(${85+Math.random()*30},${35+Math.random()*25}%,${20+Math.random()*30}%)`; c.beginPath(); c.ellipse(Math.random()*w,Math.random()*h,6,3,Math.random()*3,0,7); c.fill(); } });
  canvasTex("facade", 256, 256, (c,w,h) => { c.fillStyle = "#fff"; c.fillRect(0,0,w,h);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 14+i*84, y = 26+j*124;
      c.fillStyle = "#8a8f98"; c.fillRect(x-4,y-4,62,80); const g = c.createLinearGradient(x,y,x+54,y+72); g.addColorStop(0,"#a9c6e0"); g.addColorStop(1,"#2c4258");
      c.fillStyle = g; c.fillRect(x,y,54,72); c.fillStyle = "#8a8f98"; c.fillRect(x+25,y,4,72); } });
  canvasTex("boards", 512, 2048, (c,w,h) => { const row = h/12; c.textAlign = "center"; c.textBaseline = "middle";
    EX.forEach((name, n) => { if (!n) return; const y = (n-1)*row; c.fillStyle = "#10366e"; c.fillRect(0,y,w,row);
      c.fillStyle = "#fff"; c.font = "bold 50px system-ui"; c.fillText("BÀI " + n, w/2, y + row*0.34);
      c.font = "bold 30px system-ui"; c.fillText(name.toUpperCase(), w/2, y + row*0.74, w-20); }); });
  canvasTex("classes", 512, 1024, (c,w,h) => { const row = h/5; c.textAlign = "center"; c.textBaseline = "middle";
    [["HẠNG B  ◀ RẼ TRÁI", "HẠNG C: ĐI THẲNG ▲"], ["HẠNG B  RẼ PHẢI ▶", "HẠNG C: ĐI THẲNG ▲"], ["NƠI GHÉP XE", "HẠNG B"], ["NƠI GHÉP XE", "HẠNG C1"], ["NƠI GHÉP XE", "HẠNG C"]].forEach(([a, b], i) => {
      const y = i*row, isC = i > 2; c.fillStyle = isC ? "#a8540f" : "#10366e"; c.fillRect(0,y,w,row);
      c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(8,y+8,w-16,row-16);
      c.fillStyle = "#fff"; c.font = "bold 46px system-ui"; c.fillText(a, w/2, y + row*0.34, w-36);
      c.fillStyle = i < 2 ? "#ffc27a" : "#fff"; c.font = i < 2 ? "bold 36px system-ui" : "bold 70px system-ui"; c.fillText(b, w/2, y + row*0.70, w-36); }); });
  canvasTex("sign", 1024, 256, (c,w,h) => { c.fillStyle = "#10366e"; c.fillRect(0,0,w,h); c.strokeStyle = "#fff"; c.lineWidth = 10; c.strokeRect(14,14,w-28,h-28);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 96px system-ui"; c.fillText("SÂN TẬP LÁI XE", w/2, h/2); });
}
function speckle2(c, w, h, count, r, a) {   // mảng loang lớn
  for (let i = 0; i < count; i++) { const x = r + Math.random()*(w-2*r), y = r + Math.random()*(h-2*r), g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0, Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(128,128,128,0)");
    c.fillStyle = g; c.fillRect(x-r,y-r,2*r,2*r); }
}
// Bảng đồng hồ: tốc độ, số, vô lăng
const mkCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const clusterCv = mkCanvas(640, 244), screenCv = mkCanvas(640, 300), gearCv = mkCanvas(64, 256);
let clusterKey = "", gearKey = "";
function drawCluster() {
  const sp = Math.abs(G.v)*3.6, blink = Math.floor(performance.now()/400)%2, sig = G.x ? (G.x.hazard ? 2 : G.x.signal) : 0;
  const key = [sp.toFixed(1), G.gear, Math.round(G.sw), Math.floor(G.t), sig, sig && blink].join();
  if (key === clusterKey) return; clusterKey = key;
  const c = clusterCv.getContext("2d");
  c.fillStyle = "#06080d"; c.fillRect(0,0,640,244);
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineCap = "round";
  const dial = (x, frac, color) => { c.lineWidth = 10; c.strokeStyle = "#1d2636"; c.beginPath(); c.arc(x,132,92,0.75*Math.PI,2.25*Math.PI); c.stroke();
    c.strokeStyle = color; c.beginPath(); c.arc(x,132,92,0.75*Math.PI,(0.75+1.5*Math.max(0.005,Math.min(1,frac)))*Math.PI); c.stroke(); };
  dial(120, sp/40, "#6fa8ff"); c.fillStyle = "#fff"; c.font = "300 84px system-ui"; c.fillText(sp.toFixed(0),120,126);
  c.fillStyle = "#8fa4c4"; c.font = "22px system-ui"; c.fillText("km/h",120,182);
  dial(520, Math.abs(G.sw)/car.lock, "#ffb020"); c.fillStyle = "#fff"; c.font = "300 56px system-ui"; c.fillText(Math.round(Math.abs(G.sw))+"°",520,124);
  c.fillStyle = "#8fa4c4"; c.font = "22px system-ui"; c.fillText(Math.abs(G.sw) < 1 ? "thẳng lái" : G.sw > 0 ? "lái phải ▶" : "◀ lái trái",520,182);
  ["P","R","N","D"].forEach((g,i) => { const on = g === G.gear; c.fillStyle = on ? (g === "R" ? "#ff6a5a" : "#5dffb0") : "#46536b"; c.font = on ? "bold 62px system-ui" : "34px system-ui"; c.fillText(g, 248+i*48, 128); });
  c.fillStyle = "#cdd8ea"; c.font = "26px system-ui"; c.fillText(Math.floor(G.t)+" s",320,206);
  if (sig && blink) { c.fillStyle = "#35e06a"; c.font = "bold 46px system-ui"; if (sig === -1 || sig === 2) c.fillText("◀", 255, 40); if (sig === 1 || sig === 2) c.fillText("▶", 385, 40); }
  liveTex("cluster", clusterCv);
}
// Màn hình giữa: sơ đồ góc bánh xe và bài đang thi
function drawScreen(chassis) {
  const c = screenCv.getContext("2d"), bg = c.createLinearGradient(0,0,640,300);
  bg.addColorStop(0,"#0d1a33"); bg.addColorStop(1,"#23406e"); c.fillStyle = bg; c.fillRect(0,0,640,300);
  c.drawImage(chassis, 10, 12, 299, 276);
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#9fb6da"; c.font = "24px system-ui"; c.fillText(G.x ? "Bài " + G.x.ex : "Tập lái", 336, 52);
  c.fillStyle = "#fff"; c.font = "bold 32px system-ui";
  const words = (G.x ? EX[G.x.ex] : "Góc bánh xe").split(" "), rows = [""];
  for (const w of words) { if (c.measureText(rows[rows.length-1] + w).width > 270) rows.push(""); rows[rows.length-1] += w + " "; }
  rows.forEach((r,i) => c.fillText(r, 336, 98 + i*40));
  c.font = "300 60px system-ui"; c.fillText(Math.round(Math.abs(G.v)*3.6) + " km/h", 336, 250);
  liveTex("screenUi", screenCv);
}
// Cột bên cạnh hình camera lùi trên màn hình giữa
const camSideCv = mkCanvas(180, 300);
function drawCamSide() {
  const c = camSideCv.getContext("2d"), s = Math.round(G.sw); c.fillStyle = "#0b1220"; c.fillRect(0,0,180,300);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ff6a5a"; c.font = "bold 72px system-ui"; c.fillText("R", 90, 62);
  c.fillStyle = "#fff"; c.font = "bold 34px system-ui"; c.fillText(Math.abs(s) + "°", 90, 142);
  c.fillStyle = "#9fb6da"; c.font = "20px system-ui"; c.fillText(!s ? "thẳng lái" : s > 0 ? "lái phải ▶" : "◀ lái trái", 90, 176);
  c.fillStyle = "#ffd21f"; c.fillText("Quan sát", 90, 236); c.fillText("xung quanh xe", 90, 262);
  liveTex("camSide", camSideCv);
}
// Bảng nấc số cạnh cần số
function drawGearSelector() {
  if (G.gear === gearKey) return; gearKey = G.gear;
  const c = gearCv.getContext("2d"); c.fillStyle = "#0b0c0f"; c.fillRect(0,0,64,256); c.textAlign = "center"; c.textBaseline = "middle";
  ["P","R","N","D"].forEach((g,i) => { const on = g === G.gear; if (on) { c.fillStyle = g === "R" ? "#c2281f" : "#1f7a45"; c.fillRect(4, i*64+4, 56, 56); }
    c.fillStyle = on ? "#fff" : "#9aa3b0"; c.font = "bold 44px system-ui"; c.fillText(g, 32, i*64+34); });
  liveTex("gearsel", gearCv);
}

export { canvasTex, liveTex, speckle, makeTextures, speckle2, drawCluster, drawScreen, drawCamSide, drawGearSelector };
