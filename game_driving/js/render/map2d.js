import { collides, inTarget, startPose } from "../core/level.js";
import { D2R, MIRROR_BACK, ackermann, advance, bodyPoly, rect, steerAngle, toWorld } from "../core/vehicle.js";
import { ZONES_TINT } from "../levels/course/decals.js";
import { courseLights, lightPhase } from "../levels/course/lights.js";
import { G, car, level, view } from "../state.js";
import { EDGE, TILE_M, edgeStrips, kerbBlocks, paintAsphalt, paintGrass, underKerb } from "./ground.js";
import { $ } from "../ui/dom.js";

const mapCv = $("map"), ctx = mapCv.getContext("2d");
let mapView = { s:40, ox:0, oy:0 };
/* ----- Vẽ ----- */
function poly(c, pts, fill, stroke, lw) {
  c.beginPath(); pts.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function box(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle = fill; c.fill(); }

function drawScooter(c, spec, p, color) {
  const f = spec.wb + spec.fo, r = -spec.ro, w = spec.W/2;
  c.save(); c.translate(p.x, p.y); c.rotate(p.h);
  box(c, r, -0.06, 0.6, 0.12, 0.05, "#0b0c0e"); box(c, f-0.6, -0.06, 0.6, 0.12, 0.05, "#0b0c0e");
  box(c, r+0.03, -0.17, spec.L-0.45, 0.34, 0.15, color); box(c, r+0.13, -0.13, 0.75, 0.26, 0.12, "#17181b");
  box(c, 0.8, -w, 0.07, spec.W, 0.03, "#17181b"); c.restore();
}
// Vẽ xe trong hệ trục của xe (gốc = tâm cầu sau, +x về đầu xe)
function drawCar(c, spec, p, d, color, trainee) {
  if (spec.moto) return drawScooter(c, spec, p, color);
  const f = spec.wb + spec.fo, r = -spec.ro, w = spec.W/2;
  c.save(); c.translate(p.x, p.y); c.rotate(p.h);
  box(c, r+0.08, -w+0.1, spec.L, spec.W, 0.4, "#0004");
  const [dl, dr] = ackermann(spec, d), t = spec.tr/2;
  for (const [u,v,a] of [[0,-t,0],[0,t,0],[spec.wb,-t,dl],[spec.wb,t,dr]]) {
    c.save(); c.translate(u,v); c.rotate(a); box(c, -0.32, -0.11, 0.64, 0.22, 0.07, "#0b0c0e"); c.restore();
  }
  const mu = spec.wb - MIRROR_BACK - 0.05, mo = spec.mirrorOut ?? 0.2;      // cùng chỗ với mirrorPolys
  box(c, mu, -w-mo, 0.18, mo+0.02, 0.05, color);
  box(c, mu, w-0.02, 0.18, mo+0.02, 0.05, color);
  const xray = trainee && $("cbXray").checked;
  c.globalAlpha = xray ? 0.45 : 1;
  c.beginPath(); c.roundRect(r, -w, spec.L, spec.W, [0.25,0.5,0.5,0.25]);
  c.fillStyle = color; c.fill(); c.strokeStyle = "#0006"; c.lineWidth = 0.04; c.stroke();
  c.globalAlpha = 1;
  poly(c, [[spec.wb-0.35,-w+0.14],[spec.wb-1.0,-w+0.26],[spec.wb-1.0,w-0.26],[spec.wb-0.35,w-0.14]], "#17222e");   // kính lái
  box(c, r+0.75, -w+0.22, spec.wb-1.0-r-0.75, spec.W-0.44, 0.15, trainee ? "#f1f2f3" : "#ffffff22");             // nóc
  poly(c, [[r+0.42,-w+0.2],[r+0.75,-w+0.24],[r+0.75,w-0.24],[r+0.42,w-0.2]], "#17222e");                          // kính sau
  box(c, f-0.14, -w+0.18, 0.1, 0.38, 0.04, "#fff6c4"); box(c, f-0.14, w-0.56, 0.1, 0.38, 0.04, "#fff6c4");
  const brake = trainee && G.dir < 0 && Math.abs(G.v) > 0.01 ? "#fff" : "#ff5548";
  box(c, r+0.03, -w+0.18, 0.1, 0.34, 0.04, brake); box(c, r+0.03, w-0.52, 0.1, 0.34, 0.04, brake);
  if (trainee) {
    c.save(); c.translate(spec.wb*0.36, 0); c.rotate(Math.PI/2); c.scale(0.01,0.01);
    c.fillStyle = "#c8352b"; c.font = "bold 30px system-ui"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("TẬP LÁI", 0, 0); c.restore();
  }
  if (xray) {
    c.strokeStyle = "#0b0c0e"; c.lineWidth = 0.08;
    for (const u of [0, spec.wb]) { c.beginPath(); c.moveTo(u,-t); c.lineTo(u,t); c.stroke(); }
    for (const [u,v,a] of [[0,-t,0],[0,t,0],[spec.wb,-t,dl],[spec.wb,t,dr]]) {
      c.save(); c.translate(u,v); c.rotate(a);
      box(c, -0.33, -0.12, 0.66, 0.24, 0.07, "#0b0c0e");
      c.strokeStyle = "#ffe14d"; c.lineWidth = 0.04; c.strokeRect(-0.33, -0.12, 0.66, 0.24);
      if (u) { c.setLineDash([0.14,0.1]); c.beginPath(); c.moveTo(0.33,0); c.lineTo(1.25,0); c.stroke(); c.setLineDash([]); }
      c.restore();
    }
  }
  c.restore();
}

// Vân nền ở ba cỡ: thu nhỏ bản đồ thì dùng ảnh nhỏ hơn, khỏi rối hạt
const patterns = {};
function ground(c, name) {
  const k = c.getTransform(), px = Math.hypot(k.a, k.b)*TILE_M[name], size = [512, 128, 32].reduce((a, b) => b >= px*0.8 ? b : a, 512), id = name + size;
  if (!patterns[id]) {
    let cv = document.createElement("canvas"); cv.width = cv.height = 512; (name === "grass" ? paintGrass : paintAsphalt)(cv.getContext("2d"), 512, 512);
    while (cv.width > size) { const s = document.createElement("canvas"); s.width = s.height = cv.width/2; s.getContext("2d").drawImage(cv, 0, 0, s.width, s.width); cv = s; }
    patterns[id] = c.createPattern(cv, "repeat"); patterns[id].setTransform(new DOMMatrix().scale(TILE_M[name]/size));
  }
  return patterns[id];
}
// Đường nét của mặt bằng không đổi nên gom thành Path2D một lần cho mỗi bài
const outlines = new WeakMap();
function roadPaths(L) {
  let P = outlines.get(L); if (P) return P;
  const ring = (path, q) => { q.forEach(([x,y],i) => i ? path.lineTo(x,y) : path.moveTo(x,y)); path.closePath(); }, strip = (path, q) => ring(path, [...q.map(p => p[0]), ...q.map(p => p[1]).reverse()]);
  P = { grass:new Path2D(), kerb:new Map(), shade:new Path2D(), edge:new Path2D(), zones:[] };
  for (const q of L.grass || []) ring(P.grass, q);
  for (const { c, q } of kerbBlocks(L)) { if (!P.kerb.has(c)) P.kerb.set(c, new Path2D()); strip(P.kerb.get(c), q); q.forEach(([a],i) => i ? P.shade.lineTo(...a) : P.shade.moveTo(...a)); }
  for (const s of edgeStrips(L)) strip(P.edge, s);
  for (const z of L.shape?.zones || []) { const p = new Path2D(); z.rings.forEach(q => ring(p, q)); P.zones.push([p, ZONES_TINT[z.cls]]); }
  outlines.set(L, P); return P;
}
function drawWorld(c, overlays) {
  const L = level;
  const road = L.region && roadPaths(L);
  c.fillStyle = ground(c, L.region && !L.course ? "grass" : "asphalt"); c.fillRect(0,0,L.w,L.h);
  if (L.course) {
    c.fillStyle = ground(c, "grass"); c.fill(road.grass, "evenodd");
    for (const [p, col] of road.zones) { c.fillStyle = col; c.fill(p, "evenodd"); }
  } else if (L.region) {
    // nhựa phủ ra tới mép trong bó vỉa
    const tar = ground(c, "asphalt"); for (const q of L.region.polys) poly(c, underKerb(q), tar);
  }
  for (const q of L.decals) poly(c, q.pts, q.c);
  for (const b of L.buildings || []) {
    poly(c, [[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]], "#e8d9c3");
    c.save(); c.translate((b.x0+b.x1)/2, (b.y0+b.y1)/2); c.rotate(Math.PI/2); c.scale(0.01,0.01); c.fillStyle = "#333"; c.font = "120px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Nhà điều hành", 0, 0); c.restore();
  }
  // Ô đích
  const t = L.target;
  if (t) {
    poly(c, rect(t.x,t.y,t.a,t.len,t.wid), inTarget(L,car,G.p) ? "#2fce7a88" : "#1f8f6a66");
    c.setLineDash([0.3,0.2]); poly(c, rect(t.x,t.y,t.a,t.len,t.wid), null, "#5dffb0", 0.05); c.setLineDash([]);
    // Mũi tên trong ô đích chỉ hướng đầu xe
    c.save(); c.translate(t.x,t.y); c.rotate(t.a*D2R);
    poly(c, [[1.4,0],[0.6,-0.55],[0.6,-0.18],[-0.8,-0.18],[-0.8,0.18],[0.6,0.18],[0.6,0.55]], "#ffffff55"); c.restore();
  }
  const segs = (list, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); for (const [a,b] of list) { c.moveTo(...a); c.lineTo(...b); } c.stroke(); c.lineCap = "butt"; };
  segs(road ? L.laneMarks : L.lines, L.lineColor || "#f4f4f0", L.course ? 0.18 : 0.1);
  if (road) {
    c.fillStyle = EDGE; c.fill(road.edge);
    c.strokeStyle = "#0000004d"; c.lineWidth = 0.12; c.stroke(road.shade);             // bóng dưới chân bó vỉa
    for (const [col, p] of road.kerb) { c.fillStyle = col; c.fill(p); }
  }
  if (G.onLine) segs(L.touch, "#ffb020", 0.1);
  if (L.course) {
    for (const [n,bx,by0,h,off] of L.boards) { const [x,by] = toWorld({ x:bx, y:by0, h:h*D2R }, 0, off || L.half + 1.8);
      c.fillStyle = "#d93025"; c.beginPath(); c.arc(x, by, 1.3, 0, 7); c.fill();
      c.save(); c.translate(x, by); c.rotate(Math.PI/2); c.scale(0.01,0.01); c.fillStyle = "#fff"; c.font = "bold 150px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n,0,8); c.restore(); }
    for (const t of L.tags) { c.save(); c.translate(t.x, t.y); c.rotate(Math.PI/2);    // chữ đứng thẳng trên bản đồ đã xoay
      c.fillStyle = t.cls === "B" ? "#1f5fbf" : "#c2650f"; c.fillRect(-4, -1.3, 8, 2.6); c.scale(0.01,0.01); c.fillStyle = "#fff"; c.font = "bold 170px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HẠNG " + t.cls, 0, 8); c.restore(); }
    for (const l of courseLights(L)) { c.fillStyle = "#111"; c.beginPath(); c.arc(l.x, l.y, 0.6, 0, 7); c.fill();
      c.fillStyle = { r:"#ff3b30", y:"#ffcc00", g:"#35e06a" }[lightPhase(G.x.light, l.axis)]; c.beginPath(); c.arc(l.x, l.y, 0.4, 0, 7); c.fill(); }
  }
  c.fillStyle = "#ffffffaa"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const l of L.labels) { c.save(); c.translate(l.x,l.y); c.rotate(-Math.PI/2); c.scale(0.01,0.01); c.font = "bold 60px system-ui"; c.fillText(l.text,0,0); c.restore(); }
  for (const q of L.curbs) { poly(c, q, "#8b8880"); poly(c, q, null, "#e5c233", 0.14); }

  if (overlays && $("cbTrail").checked && G.trail.length > 1) {
    ["#ff9f43","#ff9f43","#4bd0ff","#4bd0ff"].forEach((col,i) => {
      c.strokeStyle = col + "99"; c.lineWidth = 0.07; c.beginPath();
      G.trail.forEach((s,j) => j ? c.lineTo(...s.w[i]) : c.moveTo(...s.w[i])); c.stroke();
    });
  }
  for (const o of L.cars) drawCar(c, o.spec, startPose({start:o}, o.spec), 0, o.color, false);
  drawCar(c, car, G.p, steerAngle(car,G.sw), "#e2492f", true);

  if ($("cbPath").checked) drawPrediction(c);
}

// Quỹ đạo nếu giữ nguyên vô lăng: bánh sau (vàng), góc cản ngoài cùng (trắng), đỏ = sẽ chạm
function drawPrediction(c) {
  const d = steerAngle(car, G.sw), w = car.W/2, f = car.wb + car.fo;
  const pts = [[0,-car.tr/2],[0,car.tr/2],[G.dir>0 ? f : -car.ro, -w],[G.dir>0 ? f : -car.ro, w]];
  const paths = pts.map(() => []); let hit = null;
  for (let s = 0; s <= 5; s += 0.1) {
    const q = advance(car, G.p, d, G.dir*s);
    pts.forEach(([u,v],i) => paths[i].push(toWorld(q,u,v)));
    if (collides(level, car, q)) { hit = q; break; }
  }
  paths.forEach((path,i) => {
    c.strokeStyle = hit ? "#ff5a4f" : i < 2 ? "#ffe14d" : "#ffffffcc"; c.lineWidth = i < 2 ? 0.07 : 0.045;
    c.setLineDash(i < 2 ? [] : [0.2,0.15]); c.beginPath(); path.forEach((q,j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.stroke();
  });
  c.setLineDash([]);
  if (hit) poly(c, bodyPoly(car, hit), "#ff3b3022", "#ff5a4f", 0.05);
  // Tâm quay
  if (Math.abs(d) > 0.02) {
    const R = car.wb / Math.tan(d), [cx,cy] = toWorld(G.p, 0, R);
    c.strokeStyle = "#ffffff55"; c.lineWidth = 0.025; c.setLineDash([0.12,0.12]);
    for (const [u,v] of [[0,0],[car.wb,0]]) { c.beginPath(); c.moveTo(cx,cy); c.lineTo(...toWorld(G.p,u,v)); c.stroke(); }
    c.setLineDash([]); c.fillStyle = "#fff"; c.beginPath(); c.arc(cx,cy,0.09,0,7); c.fill();
  }
}

function renderMap() {
  const dpr = devicePixelRatio || 1, W = mapCv.clientWidth, H = mapCv.clientHeight;
  if (W && H) {
  if (mapCv.width !== Math.round(W*dpr) || mapCv.height !== Math.round(H*dpr)) { mapCv.width = Math.round(W*dpr); mapCv.height = Math.round(H*dpr); }
  // Sa hình được xoay 90° ngược kim đồng hồ: điểm (x, y) hiện ở (y, w - x)
  const turned = level.rotate, mw = turned ? level.h : level.w, mh = turned ? level.w : level.h;
  const follow = level.course && !view.overview;
  const s = follow ? Math.min(W, H)/32 : Math.min(W/mw, H/mh);
  const cx = turned ? G.p.y : G.p.x, cy = turned ? level.w - G.p.x : G.p.y;
  mapView = follow ? { s, ox:W/2 - cx*s, oy:H/2 - cy*s } : { s, ox:(W - mw*s)/2, oy:(H - mh*s)/2 };
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,mapCv.width,mapCv.height);
  if (turned) ctx.setTransform(0,-s*dpr,s*dpr,0,mapView.ox*dpr,(mapView.oy + level.w*s)*dpr);
  else ctx.setTransform(s*dpr,0,0,s*dpr,mapView.ox*dpr,mapView.oy*dpr);
  ctx.save(); ctx.beginPath(); ctx.rect(0,0,level.w,level.h); ctx.clip(); drawWorld(ctx, true); ctx.restore();
  // Thước tỉ lệ
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const bx = Math.max(12, mapView.ox + 12), by = Math.min(H - 14, mapView.oy + mh*s - 14);
  ctx.fillStyle = "#fff"; ctx.fillRect(bx, by, 2*s, 3); ctx.fillRect(bx, by-4, 2, 11); ctx.fillRect(bx+2*s-2, by-4, 2, 11);
  ctx.font = "12px system-ui"; ctx.textAlign = "left"; ctx.fillText("2 m", bx+2*s+6, by+5);
  }

}

export { mapCv, ctx, mapView, poly, box, drawCar, drawWorld, drawPrediction, renderMap };
