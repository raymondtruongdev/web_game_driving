// Sinh sa_hinh_hang_B.svg từ chính mặt bằng trong game:  node tools/sahinh.mjs
import { writeFileSync } from "node:fs";
import { CARS, toWorld, D2R, bodyPoly } from "../js/core/vehicle.js";
import { startPose } from "../js/core/level.js";
import { courseLevel } from "../js/levels/course/layout.js";
import { ZONES_2D } from "../js/levels/course/decals.js";
import { courseLights } from "../js/levels/course/lights.js";
import { EX } from "../js/levels/course/names.js";

const L = courseLevel(CARS.sedan), o = [], n = v => +v.toFixed(2);
const pts = p => p.map(([x,y]) => `${n(x)},${n(y)}`).join(" ");
const poly = (p, fill, extra = "") => o.push(`<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`);
const lines = (list, col, w) => o.push(`<path d="${list.map(([a,b]) => `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`).join("")}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`);
const text = (x, y, t, size = 2.2, extra = 'text-anchor="middle"') => o.push(`<text x="${n(x)}" y="${n(y)}" font-size="${size}" ${extra}>${t}</text>`);
// Chữ đứng thẳng tại (x, y) trong phần bản đồ đã xoay; dy tính theo màn hình
const upright = (x, y, t, size, extra, dy = 0) => o.push(`<text transform="translate(${n(x)} ${n(y)}) rotate(90)" y="${dy}" font-size="${size}" text-anchor="middle" ${extra}>${t}</text>`);

o.push(`<rect width="${L.w}" height="${L.h}" fill="#4b4f56"/>`);
const shape = (rings, fill) => o.push(`<path d="${rings.map(p => "M" + pts(p).replaceAll(" ", "L") + "Z").join("")}" fill="${fill}" fill-rule="evenodd"/>`);
shape(L.grass, "#3f9b4f");
for (const z of L.shape.zones) shape(z.rings, ZONES_2D[z.cls]);
lines(L.kerbs, "#c9c6bb", 0.3);
for (const b of L.buildings) { o.push(`<rect x="${b.x0}" y="${b.y0}" width="${b.x1-b.x0}" height="${b.y1-b.y0}" fill="#e8d9c3"/>`); upright((b.x0+b.x1)/2, (b.y0+b.y1)/2, "Nhà điều hành", 1.2, "", 0.6); }
for (const c of L.cars) poly(bodyPoly(CARS.sedan, startPose({ start:c }, CARS.sedan)), "#d7dce2");
for (const d of L.decals) poly(d.pts, d.c, `stroke="${d.c}" stroke-width=".08"`);
lines(L.lines, "#fff", 0.22);

// Mũi tên chiều chạy
let last = 0;
for (let i = 1; i < L.route.length - 1; i++) {
  const r = L.route[i];
  if (r.s - last < 11) continue;
  last = r.s;
  const a = L.route[i-1].p, b = L.route[i+1].p, deg = Math.atan2(b[1]-a[1], b[0]-a[0]) / D2R;
  o.push(`<path d="M1.1 0L-.8 .8L-.3 0L-.8 -.8Z" fill="#fff" transform="translate(${n(r.p[0])} ${n(r.p[1])}) rotate(${n(deg)})"/>`);
}
for (const l of courseLights(L)) o.push(`<circle cx="${n(l.x)}" cy="${n(l.y)}" r=".8" fill="#111"/><circle cx="${n(l.x)}" cy="${n(l.y)}" r=".45" fill="#ff3b30"/>`);
for (const [id, x, y, h, off] of L.boards) {
  const [bx, by] = toWorld({ x, y, h:h*D2R }, 0, off || L.half + 2);
  o.push(`<circle cx="${n(bx)}" cy="${n(by)}" r="2" fill="#fff" stroke="#111" stroke-width=".25"/>`);
  upright(bx, by, id, 2.4, 'font-weight="700"', 0.9);
}

for (const t of L.tags) {
  o.push(`<rect x="-4" y="-1.5" width="8" height="3" rx=".5" transform="translate(${t.x} ${t.y}) rotate(90)" fill="${t.cls === "B" ? "#1f5fbf" : "#c2650f"}"/>`);
  upright(t.x, t.y, "HẠNG " + t.cls, 2, 'font-weight="700" fill="#fff"', 0.8);
}

// Chú giải bên phải
const side = 52, head = 11, MW = L.h, MH = L.w;   // bản đồ xoay: rộng = h, cao = w
const legend = EX.slice(1).map((name, i) => {
  const y = 3 + i*13.4;
  return `<rect x="${MW+3}" y="${y}" width="${side-4}" height="8" fill="none" stroke="#222" stroke-width=".25"/><circle cx="${MW+8}" cy="${y+4}" r="2.4" fill="none" stroke="#222" stroke-width=".25"/><text x="${MW+8}" y="${y+5}" font-size="2.6" text-anchor="middle">${i+1}</text><text x="${MW+12}" y="${y+5}" font-size="${name.length > 26 ? 2.2 : 2.7}">${name}</text>`;
}).join("");
const W = MW + side, H = MH + head + 2;
writeFileSync(new URL("../sa_hinh_hang_B.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 ${-head} ${W+2} ${H}" width="${(W+2)*7}" height="${H*7}" font-family="Arial, Helvetica, sans-serif">
<rect x="-2" y="${-head}" width="${W+2}" height="${H}" fill="#fff"/>
<text x="${W/2}" y="-3.5" font-size="5.6" font-weight="700" text-anchor="middle">11 BÀI THI HẠNG B (sân có cả bài hạng C1, C)</text>
<g transform="translate(0 ${L.w}) rotate(-90)">
${o.join("\n")}
</g>
${legend}
</svg>
`);
