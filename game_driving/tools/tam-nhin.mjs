// Tính một bài tập như ngoài thực tế: tầm nhìn từ ghế lái, mép gương so với đầu xe, đường chạy tốt nhất,
// và ở mỗi điểm dừng thì người lái thấy gì qua kính lái, cửa sổ, hai gương.   node tools/tam-nhin.mjs <số bài> [--tu=<vị trí bắt đầu>] [--vao=<ô đích>] [--day-du]
// Dùng đúng các hàm dựng hình của game nên số in ra là số người chơi nhìn thấy. Giải thích: doc/tinh-toan.md mục 10.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
const el = () => ({ value:"practice", style:{}, checked:false, classList:{ toggle() {}, contains:() => false }, getContext:() => null, addEventListener() {} });
const els = {}; globalThis.document = { getElementById:id => els[id] ||= el(), createElement:el, querySelectorAll:() => [], body:el() };
const imp = f => import("../js/" + f);
const [V, L0, G0, S, I] = await Promise.all(["core/vehicle.js", "core/level.js", "core/geometry.js", "state.js", "levels/index.js"].map(imp));
await imp("render3d/renderer.js");
const B = await imp("render3d/backcam.js");
const [C, M] = await Promise.all(["render3d/car.js", "render3d/mirrors.js"].map(imp));
const { D2R, advance, bodyPoly, mirrorPolys, toWorld, toLocal } = V, f2 = x => +x.toFixed(2), deg = a => Math.round(a/D2R);
const car = V.CARS.sedan, n = +(process.argv[2] || 5), from = process.argv.find(a => a.startsWith("--tu=")), to = process.argv.find(a => a.startsWith("--vao=")), level = I.LEVELS[n].build(car, from?.slice(5), to?.slice(6)), start = L0.startPose(level, car);
S.setSession(level, car, { p:start, sw:0, v:0, dir:1, x:null });
const F = car.wb + car.fo, hw = car.W/2, cab = C.cabin(car), E = cab.eye, [mL, mR] = M.mirrorDefs();

/* 1. Hình học quay vòng */
const rin = car.Rmin - hw, rout = Math.max(...bodyPoly(car, { x:0, y:0, h:0 }).map(([u, v]) => Math.hypot(u, v + car.Rmin)));
// Lối đi hẹp nhất để ra một lần: xe hai bên có sườn cách tim xe mình `side` mét, mũi lùi sau miệng ô `nose` mét
const oneGo = (side, nose) => rout - Math.sqrt(Math.max(0, rin*rin - Math.max(0, car.Rmin - side)**2)) - nose;

/* 2. Tầm nhìn */
// Tia nhìn sát mặt táp-lô và nắp ca-pô: ở cách đầu xe d mét, vật thấp hơn độ cao này thì bị che
function hoodLine(d) {
  const x = F + d; let z = -Infinity; const see = (u, top) => { z = Math.max(z, E[1] + (top - E[1])*(x - E[0])/(u - E[0])); };
  see(cab.cowl - 0.08, cab.belt + 0.005);
  for (let i = 0; i <= 60; i++) { const u = cab.cowl + (F - cab.cowl)*i/60; see(u, C.bodyTop(car, u) + C.HOOD_CROWN*(1 - (E[2]/(hw-0.09))**2)); }
  return z;
}
let blind = 0; while (hoodLine(blind) > 0) blind += 0.01;
// Mép vỏ gương chiếu xuống mặt đường: so với đầu xe (dương = trước đầu xe) và so với sườn xe
const drop = p => { const t = E[1]/(E[1] - p[1]); return { truocDauXe:f2(E[0] + (p[0]-E[0])*t - F), cachSuon:f2(Math.abs(E[2] + (p[2]-E[2])*t) - hw) }; };
const edge = (d, a, b) => d.c.map((c, i) => c + d.right[i]*a*(d.w/2+0.026)*-d.s + d.up[i]*b*(d.h/2+0.024) - d.n[i]*0.015);   // a = 1: mép trong
const mirrorEdge = d => Object.fromEntries([["mepDuoi_trong", 1, -1], ["mepDuoi_giua", 0, -1], ["mepDuoi_ngoai", -1, -1]].map(([k, a, b]) => [k, drop(edge(d, a, b))]));

/* 3. Khoảng cách tới vật cản */
const gapPoly = (A, B) => { if (G0.overlap(A, B)) return 0; let m = Infinity;
  for (const [P, Q] of [[A, B], [B, A]]) for (const [x, y] of P) for (let i = 0; i < Q.length; i++) m = Math.min(m, G0.segDist(x, y, Q[i], Q[(i+1)%Q.length])); return m; };
const round = q => { const x = q.reduce((a, c) => a + c[0], 0)/q.length, y = q.reduce((a, c) => a + c[1], 0)/q.length; return { q, x, y, r:Math.max(...q.map(c => Math.hypot(c[0]-x, c[1]-y))) }; };
const solids = level.solids.map(round), enough = level.keep ? level.keep + 0.1 : 0.3;      // level.keep: bài yêu cầu luôn cách vật cản chừng này
// Đủ xa vật cản không: vật có vòng tròn bao ngoài tầm thì bỏ qua cho nhanh
const clear = (p, margin) => { const own = [bodyPoly(car, p), ...mirrorPolys(car, p)].map(round);
  return own.every(a => solids.every(o => Math.hypot(a.x-o.x, a.y-o.y) - a.r - o.r >= margin || gapPoly(a.q, o.q) >= margin)); };
// Khoảng cách tới vật cản gần nhất; xa hơn `cap` thì trả về cap
const gap = (p, cap = 20) => { let m = cap; for (const a of [bodyPoly(car, p), ...mirrorPolys(car, p)].map(round)) for (const o of solids)
  if (Math.hypot(a.x-o.x, a.y-o.y) - a.r - o.r < m) { m = Math.min(m, gapPoly(a.q, o.q)); if (!m) return 0; } return m; };
// Tìm đường chỉ dùng ba thế vô lăng (hết trái, thẳng, hết phải), ưu tiên ít lần đổi số, luôn cách vật cản ít nhất `margin`
// Bài đỗ vào ô (level.parkIn): dò ngược từ tư thế đã đỗ ra tới làn xuất phát, rồi lật lại (xem planIn)
function plan(margin, from = start, back = false) {
  const step = 0.15, key = (p, d, s) => [Math.round(p.x/0.1), Math.round(p.y/0.1), Math.round(Math.atan2(Math.sin(p.h), Math.cos(p.h))/(3*D2R)), d, s].join();
  const T = level.target, off = car.L/2 - car.ro, hTo = p => Math.hypot(p.x + off*Math.cos(p.h) - T.x, p.y + off*Math.sin(p.h) - T.y), at = p => { const [u, v] = toLocal(start, p.x, p.y); return [u, v, Math.atan2(Math.sin(p.h-start.h), Math.cos(p.h-start.h))]; };
  const h = back ? p => { const [u, v, a] = at(p); return Math.hypot(Math.max(0, u - 6), v) + 2*Math.max(0, Math.abs(a) - 0.3); } : hTo;
  const done = back ? p => { const [u, v, a] = at(p); return u > 3 && u < 8 && Math.abs(v) < 0.5 && Math.abs(a) < 0.3; } : p => L0.inTarget(level, car, p);
  const heap = [], push = q => { let i = heap.push(q) - 1; while (i) { const j = (i-1) >> 1; if (heap[j].f <= q.f) break; heap[i] = heap[j]; i = j; } heap[i] = q; };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2*i+1; if (c >= heap.length) break; if (c+1 < heap.length && heap[c+1].f < heap[c].f) c++; if (heap[c].f >= l.f) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return t; };
  const seen = new Set(), free = new Map(); push({ p:from, g:0, f:h(from), d:1, s:0 });
  for (let k = 0; heap.length && k < (back ? 500000 : 250000); k++) {
    const c = pop(), id = key(c.p, c.d, c.s); if (seen.has(id)) continue; seen.add(id);
    if (done(c.p)) { const out = []; for (let q = c; q.prev; q = q.prev) out.unshift(q); return out; }
    for (const d of [1, -1]) for (const s of [-1, 0, 1]) {
      const p = advance(car, c.p, s*car.dmax, d*step), g = c.g + step + (d !== c.d ? 4 : 0) + (s !== c.s ? 0.4 : 0);
      if (seen.has(key(p, d, s))) continue;
      const fk = [p.x, p.y, p.h].map(v => v.toFixed(2)).join(); if (!free.has(fk)) free.set(fk, clear(p, margin));
      if (free.get(fk)) push({ p, g, f:g + h(p), d, s, prev:c });
    }
  }
  return null;
}
// Đường vào ô = đoạn đi từ chỗ xuất phát tới đầu đường dò (thẳng, rồi hai cung ngược chiều cho khớp vị trí và hướng) + đường dò lật ngược
function planIn(margin) {
  const path = plan(margin, level.parkIn, true); if (!path) return null;
  const out = []; for (const q of [...path].reverse()) { const l = out.at(-1); if (l && l.d === -q.d && l.s === q.s) l.len += 0.15; else out.push({ d:-q.d, s:q.s, len:0.15 }); }
  const e = path.at(-1).p, [u, v] = toLocal(start, e.x, e.y), a = Math.atan2(Math.sin(e.h-start.h), Math.cos(e.h-start.h)), k = Math.tan(car.dmax)/car.wb;
  let best = null;
  for (const s of [1, -1]) for (let x = 0; x < 3; x += 0.005) { const y = x - s*a/k; if (y < 0) continue;
    const m = advance(car, advance(car, { x:0, y:0, h:0 }, s*car.dmax, x), -s*car.dmax, y), err = Math.abs(m.y - v); if (u - m.x > 0 && (!best || err < best.err)) best = { err, s, x, y, go:u - m.x }; }
  if (!best || best.err > 0.02) return null;
  return [{ d:1, s:0, len:best.go }, { d:1, s:best.s, len:best.x }, { d:1, s:-best.s, len:best.y }, ...out].filter(l => l.len > 0.01).reduce((o, l) => { const q = o.at(-1); if (q && q.d === l.d && q.s === l.s) q.len += l.len; else o.push(l); return o; }, []);
}
const legs = path => { const out = []; for (const q of path) { const l = out.at(-1); if (l && l.d === q.d && l.s === q.s) { l.len += 0.15; l.end = q.p; l.min = Math.min(l.min, gap(q.p)); } else out.push({ d:q.d, s:q.s, len:0.15, end:q.p, min:gap(q.p) }); } return out; };

// Bài có sẵn đường lái chuẩn (level.way): đi đúng đường đó, đo chỗ hẹp nhất từng chặng
const drivePath = way => { let p = start; return way.map(([d, s, len]) => { const a = p; let min = Infinity;
  for (let q = 0; q < len + 0.049; q += 0.05) { p = advance(car, a, s*car.dmax, d*Math.min(q, len)); min = Math.min(min, gap(p)); } return { d, s, len, end:p, min }; }); };
// Đường ngắn nhất thường đi sát vật cản. Giữ nguyên các chặng, chỉnh độ dài từng chặng để chỗ hẹp nhất rộng ra và dừng gọn trong ô
function widen(ls, seed) {
  const T = level.target, off = car.L/2 - car.ro;
  const drive = len => { let p = start; const out = []; len.forEach((l, i) => { const a = p; let m = Infinity;
    for (let s = 0.1; s < l + 0.099; s += 0.1) { p = advance(car, a, ls[i].s*car.dmax, ls[i].d*Math.min(s, l)); m = Math.min(m, gap(p, enough + 0.15)); if (!m) break; }
    out.push({ ...ls[i], len:l, end:p, min:m }); }); return out; };
  // điểm: chỗ hẹp nhất (quá `enough` coi như đủ), cộng khoảng hở trung bình các chặng, trừ lệch khỏi giữa ô đích
  const score = o => { const e = o.at(-1).end, a = T.a*D2R, x = e.x + off*Math.cos(e.h) - T.x, y = e.y + off*Math.sin(e.h) - T.y, m = Math.min(...o.map(l => l.min));
    if (!m || !L0.inTarget(level, car, e)) return -10 - Math.hypot(x, y) - (m ? 0 : 100);
    return 10*Math.min(m, enough) + o.reduce((q, l) => q + Math.min(l.min, enough), 0)/o.length - 3*Math.abs(Math.atan2(Math.sin(e.h-a), Math.cos(e.h-a))) - 0.05*Math.abs(x*Math.cos(a) + y*Math.sin(a)) - Math.max(0, Math.abs(y*Math.cos(a) - x*Math.sin(a)) - 0.1) - 0.02*o.reduce((q, l) => q + l.len, 0); };
  // Luyện kim mô phỏng, hạt giống cố định nên lần nào chạy cũng ra cùng kết quả
  let r = seed*7919 + 1; const rnd = () => (r = (r*48271) % 2147483647)/2147483647;
  let len = ls.map(l => l.len), now = drive(len), val = score(now), best = now, top = val;
  for (let k = 0, N = 9000; k < N; k++) {
    const heat = 0.6*(1 - k/N)**2 + 0.002, t = [...len], width = 0.8*(1 - k/N) + 0.06;
    for (let c = 0; c < 1 + 3*rnd(); c++) { const i = Math.floor(rnd()*t.length); t[i] = Math.max(0, t[i] + (rnd() - 0.5)*2*width); }
    const o = drive(t), v = score(o);
    if (v > val || rnd() < Math.exp((v - val)/heat)) { len = t; val = v; if (v > top) { top = v; best = o; } }
  }
  const fine = drive(best.map(l => Math.round(l.len*20)/20)), ok = score(fine) > -5 ? fine : best;      // làm tròn 5 cm cho dễ nhớ
  return { v:score(ok), ls:ok.filter(l => l.len > 0.04) };
}
// Chèn một đoạn thẳng lái vào giữa hai chặng đánh lái liền nhau, và ở cuối
const loosen = ls => { const o = []; ls.forEach((l, i) => { if (i && l.s && ls[i-1].s) o.push({ d:ls[i-1].d, s:0, len:0 }); o.push(l); }); if (o.at(-1).s) o.push({ d:o.at(-1).d, s:0, len:0 }); return o; };

/* 4. Người lái thấy gì khi xe ở vị trí p */
const NAME = o => o.spec.name;
function sees(p) {
  const own = bodyPoly(car, p), out = [];
  level.cars.forEach((o, i) => {
    const q = L0.startPose({ start:o }, o.spec), w = o.spec.W/2, near = gapPoly(own, bodyPoly(o.spec, q)); if (near > 4) return;
    for (const [ten, u, v] of [["mũi trái", o.spec.wb+o.spec.fo, -w+0.18], ["mũi phải", o.spec.wb+o.spec.fo, w-0.18], ["đuôi trái", -o.spec.ro, -w+0.18], ["đuôi phải", -o.spec.ro, w-0.18]]) {
      const P = toWorld(q, u, v), [x, z] = toLocal(p, ...P), r = { xe:`${i+1}. ${NAME(o)}`, diem:ten, truocDauXe:f2(x-F), ngang:f2(z), gocNhin:deg(Math.atan2(z-E[2], x-E[0])) };
      const cross = (a, b, skip) => level.cars.some((c, j) => j !== skip && G0.overlap([a, b], bodyPoly(c.spec, L0.startPose({ start:c }, c.spec))));
      for (const d of [mL, mR]) { const [a, b] = M.onMirror(E, d, [x, 0.5, z]), c = [d.c[0], d.c[2] + d.s*0.02];     // điểm ở cản xe, cao 0,5 m
        const behind = x < d.c[0] && Math.abs(a) <= 1 && Math.abs(b) <= 1, W = toWorld(p, ...c), pull = [P[0]+(W[0]-P[0])*0.02, P[1]+(W[1]-P[1])*0.02];
        if (behind && !G0.overlap([W, P], own) && !cross(W, pull, i)) r[d.s < 0 ? "guongTrai" : "guongPhai"] = [f2(a), f2(b)]; }
      { const e = B.camEye(car), q2 = B.onCam(car, [x, 0.5, z]), W = toWorld(p, e[0], 0), pull = [P[0]+(W[0]-P[0])*0.02, P[1]+(W[1]-P[1])*0.02];
        if (B.inCam(q2) && !G0.overlap([W, P], own) && !cross(W, pull, i)) r.camera = q2.map(f2); }
      out.push(r);
    }
  });
  return out;
}
const ahead = p => { let d = 0; while (d < 12) { const P = toWorld(p, F + d, E[2]); if (level.solids.some(o => G0.inPoly(...P, o))) return f2(d); d += 0.01; } return null; };
const corners = p => Object.fromEntries([["goc_truoc_trai", F-0.1, -hw+0.15], ["goc_truoc_phai", F-0.1, hw-0.15], ["goc_sau_trai", -car.ro, -hw+0.15], ["goc_sau_phai", -car.ro, hw-0.15], ["guong_trai", mL.c[0], -hw-0.2], ["guong_phai", mL.c[0], hw+0.2]]
  .map(([k, u, v]) => { const q = toWorld(p, u, v); return [k, f2(Math.min(...level.solids.map(o => G0.inPoly(...q, o) ? 0 : Math.min(...o.map((a, i) => G0.segDist(...q, a, o[(i+1)%o.length]))))))]; }));

const R = { bai:I.LEVELS[n].name, hinhHoc:{ tamQuay:f2(car.Rmin), banKinhTrong:f2(rin), banKinhNgoai:f2(rout) },
  tamNhin:{ matDuongBiCheTruocDauXe:f2(blind), nhinThayTuDoCao:Object.fromEntries([0.2,0.3,0.5,1,1.5,2,3].map(d => [d + " m", f2(hoodLine(d))])), guongTrai:mirrorEdge(mL), guongPhai:mirrorEdge(mR) } };
if (level.exit) R.raMotLan = { loiDiCanCo:f2(oneGo(level.exit.side, level.exit.nose)), loiDiCo:level.exit.free };
const shifts = ls => ls.filter((l, i) => i && l.d !== ls[i-1].d).length;
const only = process.argv.find(a => a.startsWith("--cach="));
if (only) {        // tiến trình con: tìm đường với một mức khoảng cách
  const m = +only.slice(7), path = level.parkIn ? planIn(m) : plan(m); console.log(JSON.stringify(path && (level.parkIn ? path : legs(path)))); process.exit(0);
}
const tune = process.argv.find(a => a.startsWith("--chinh="));
if (tune) { const [seed, ...t] = tune.slice(8).split("/"); console.log(JSON.stringify(widen(JSON.parse(t.join("/")), +seed))); process.exit(0); }
if (level.target) {
  // Thử nhiều mức khoảng cách cùng lúc; chọn đường ít đổi số nhất, bằng nhau thì lấy đường cách vật cản xa hơn
  const child = arg => new Promise(ok => execFile(process.execPath, [fileURLToPath(import.meta.url), String(n), arg, ...[from, to].filter(Boolean)], { maxBuffer:1e8 }, (e, out) => ok(e ? null : JSON.parse(out))));
  const run = async m => ({ m, ls:await child("--cach=" + m) });
  const all = level.way ? [{ m:level.keep, ls:drivePath(level.way) }] : (await Promise.all((level.keep ? [0, 0.05, 0.1, 0.2, 0.3].map(d => +(level.keep - d).toFixed(2)) : [0.3, 0.25, 0.2, 0.15, 0.1]).map(run))).filter(a => a.ls);
  if (!level.way) R.cacCach = all.map(a => `cách ${a.m} m: đổi số ${shifts(a.ls)} lần`);
  const best = all.sort((a, b) => shifts(a.ls) - shifts(b.ls) || b.m - a.m)[0];
  if (best && level.way) R.duongLai = level.way.map(l => l.join(":")).join(",");
  else if (best) { const tries = await Promise.all([1,2,3,4,5,6].map(k => child(`--chinh=${k}/${JSON.stringify(loosen(best.ls))}`)));
    best.ls = tries.filter(Boolean).sort((a, b) => b.v - a.v)[0].ls; R.duongLai = best.ls.map(l => [l.d, l.s, f2(l.len)].join(":")).join(","); }
  if (level.way) {        // lái lệch từng chặng chừng này thì còn cách vật cản bao nhiêu
    R.saiSo = [0.05, 0.1, 0.15].map(e => { const m = level.way.flatMap((_, i) => [-e, e].map(x => drivePath(level.way.map((l, j) => j === i ? [l[0], l[1], l[2] + x] : l)))).map(ls => [Math.min(...ls.map(l => l.min)), L0.inTarget(level, car, ls.at(-1).end)]);
      return `lệch ${e} m ở một chặng: còn cách ít nhất ${f2(Math.min(...m.map(q => q[0])))} m, ${m.filter(q => q[1]).length}/${m.length} vẫn gọn trong ô`; }); }
  if (best) R.dapAn = { luonCachVatCan:f2(Math.min(...best.ls.map(l => l.min))), soLanDoiSo:shifts(best.ls), batDau:{ goc:corners(start), thay:sees(start) },
    chang:best.ls.map(l => ({ lam:`${l.d > 0 ? "tiến" : "lùi"}, ${["hết lái trái", "thẳng lái", "hết lái phải"][l.s+1]}`, dai:f2(l.len), lech:deg(Math.atan2(Math.sin(l.end.h-start.h), Math.cos(l.end.h-start.h))), hepNhat:f2(l.min), truocMat:ahead(l.end), goc:corners(l.end), thay:sees(l.end) })) };
}
{ const full = process.argv.includes("--day-du"), show = t => full || t.guongTrai || t.guongPhai || t.camera || (Math.abs(t.gocNhin) < 60 && t.truocDauXe < 2.5);   // mặc định chỉ in điểm người lái nhìn thấy dễ dàng
  const row = t => `    ${t.xe} ${t.diem}: ${t.truocDauXe >= 0 ? "trước" : "sau"} đầu xe ${Math.abs(t.truocDauXe)} m, ngang ${t.ngang} m, góc nhìn ${t.gocNhin}°` + (t.guongTrai ? ` · gương trái ${t.guongTrai}` : "") + (t.guongPhai ? ` · gương phải ${t.guongPhai}` : "") + (t.camera ? ` · camera lùi ${t.camera}` : "");
  console.log(R.bai, "\nHình học:", R.hinhHoc, "\nTầm nhìn:"); console.dir(R.tamNhin, { depth:4 }); if (R.raMotLan) console.log("Ra một lần:", R.raMotLan);
  if (R.saiSo) console.log(R.saiSo.join("\n"));
  if (R.cacCach) console.log(R.cacCach.join(" · ")); if (!R.dapAn) console.log("KHÔNG TÌM THẤY ĐƯỜNG"); else { console.log("Đáp án: luôn cách vật cản", R.dapAn.luonCachVatCan, "m, đổi số", R.dapAn.soLanDoiSo, "lần\n  Để lái thử:", R.duongLai, "\n  Lúc đầu", R.dapAn.batDau.goc); R.dapAn.batDau.thay.filter(show).forEach(t => console.log(row(t)));
    R.dapAn.chang.forEach((c, i) => { console.log(`  ${i+1}. ${c.lam} ${c.dai} m → lệch ${c.lech}°, hẹp nhất ${c.hepNhat} m, trước mắt còn ${c.truocMat} m`, c.goc); c.thay.filter(show).forEach(t => console.log(row(t))); }); } }
