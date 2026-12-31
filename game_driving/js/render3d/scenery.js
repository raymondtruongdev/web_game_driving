import { startPose } from "../core/level.js";
import { buildParked } from "./car.js";
import { buildCourseScenery } from "./course-scenery.js";
import { Mesh, V3 } from "./mesh.js";
import { buildRoads } from "./roads.js";
import { level } from "../state.js";

/* --- Cảnh vật --- */
function buildStatic() {
  const L = level, m = new Mesh(), W = L.w, H = L.h;
  const rnd = i => { const x = Math.sin(i*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
  const slab = (x0,x1,y0,y1,h,col) => m.flat([[x0,y0],[x1,y0],[x1,y1],[x0,y1]], h, col);
  m.use("grass"); slab(-120,W+120,-120,H+120,-0.04,"#d9dacb");
  if (!L.region) { m.use("asphalt"); slab(-7,W+9,-1.6,H+1.6,-0.012,"#c4c7cf"); slab(0,W,0,H,-0.006,"#ffffff"); }
  const seg = (a,b,wd,h,col) => { const n = V3.norm([-(b[1]-a[1]), b[0]-a[0], 0]), o = [n[0]*wd/2, n[1]*wd/2];
    m.flat([[a[0]+o[0],a[1]+o[1]],[b[0]+o[0],b[1]+o[1]],[b[0]-o[0],b[1]-o[1]],[a[0]-o[0],a[1]-o[1]]], h, col); };
  if (L.region) buildRoads(m, L);
  else {
  m.use("asphalt", 0.1);
  for (const q of L.decals) m.use(q.tex || "concrete").flat(q.pts, 0.001, q.c);
  m.use("asphalt", 0.1); if (L.lineColor) m.use("concrete");
  for (const [a,b,wd] of L.lines) seg(a,b,wd || 0.11,0.004,L.lineColor || "#ffffff");
  // Gờ đỏ trắng quanh sân, tường bê tông
  m.use("concrete");
  for (let x = 0; x < W; x += 0.8) for (const y of [-0.62, H+0.62]) m.box(x,x+0.8,0,0.06,y-0.14,y+0.14, Math.round(x/0.8)%2 ? "#d0342a" : "#f1f1ee");
  for (let y = 0; y < H; y += 0.8) for (const x of [-0.62, W+0.62]) m.box(x-0.14,x+0.14,0,0.06,y,Math.min(H,y+0.8), Math.round(y/0.8)%2 ? "#d0342a" : "#f1f1ee");
  L.solids.slice(0,4).forEach(q => { m.use("concrete").prism(q, 0, 0.5, "#e4e2dc"); });
  for (const q of L.curbs) { m.use("concrete").prism(q, 0, 0.15, "#cfccc4");
    for (let x = 0; x < W; x += 0.7) m.box(x,x+0.35,0.15,0.156,q[0][1],q[0][1]+0.16,"#e8bd23"); }
  // Hộ lan thép và hàng rào lưới
  for (const y of [-1.7, H+1.7]) {
    for (let x = -6; x <= W+8; x += 2) { m.use("white",0.5).box(x-0.05,x+0.05,0,0.85,y-0.04,y+0.04,"#767c85"); m.box(x-0.03,x+0.03,0.85,2.4,y+(y<0?-0.5:0.47),y+(y<0?-0.47:0.5),"#8b929b"); }
    for (const z of [0.55,0.75]) m.use("white",0.8).tube([[-6,z,y],[W/2,z,y],[W+8,z,y]], 0.065, "#c3c9d1", 8);
    for (const z of [1.4,1.9,2.4]) m.use("white",0.3).tube([[-6,z,y+(y<0?-0.48:0.48)],[W+8,z,y+(y<0?-0.48:0.48)]], 0.012, "#8b929b", 4);
  }
  }
  for (const o of L.cars) { const cm = new Mesh(), p = startPose({ start:o }, o.spec); buildParked(cm, o.spec, o.color, o.roof); m.append(cm, p); }
  if (L.course) buildCourseScenery(m, L);
  else {
  // Cổng đèn đầu sân
  const gx = W+2.4;
  m.use("white",0.6);
  for (const y of [-1.2, H+1.2]) m.tube([[gx,0,y],[gx,5.2,y]], 0.14, "#5d636c");
  for (const z of [4.6,5.2]) m.tube([[gx,z,-1.2],[gx,z,H+1.2]], 0.06, "#8a9099", 8);
  for (let y = -1.2; y < H+1; y += 0.9) m.tube([[gx,4.6,y],[gx,5.2,y+0.45],[gx,4.6,y+0.9]], 0.025, "#8a9099", 5);
  m.use("white",0.2);
  for (let i = 0; i < 4; i++) { const y = 2.6+i*0.55; m.box(gx-0.18,gx,3.95,4.55,y-0.23,y+0.23,"#17181b"); m.use("white",-1).blob([gx-0.2,4.25,y],0.04,0.15,0.15,i<2?"#ff3b30":"#4a0f0c"); m.use("white",0.2); }
  m.use("sign",-1).quad([gx-0.1,4.0,H/2-0.4],[gx-0.1,4.0,H/2+4.2],[gx-0.1,5.15,H/2+4.2],[gx-0.1,5.15,H/2-0.4],"#ffffff",[[0,1],[1,1],[1,0],[0,0]]);
  // Cột đèn, cờ
  for (let x = -4; x <= W+6; x += 8) {
    m.use("white",0.5).tube([[x,0,H+2.6],[x,5.5,H+2.6],[x,5.8,H+2.2],[x,5.8,H+1.7]], 0.07, "#6d737c", 8);
    m.box(x-0.14,x+0.14,5.68,5.8,H+1.4,H+1.8,"#e8eaee");
  }
  for (let i = 0; i < 5; i++) { const x = 3+i*1.3, y = -3.1;
    m.use("white",0.5).tube([[x,0,y],[x,4.2,y]], 0.035, "#d9dce1", 6);
    m.use("white",0).box(x+0.03,x+0.85,3.2,4.15,y-0.01,y+0.01, ["#da251d","#2167b0","#da251d","#2a9d5a","#e8a317"][i]);
    if (i%2 === 0 && i < 3) { const cx = x+0.44, cy = 3.68; for (let k = 0; k < 5; k++) { const P = (j,r) => [cx + r*Math.sin(j*Math.PI/5), cy + r*Math.cos(j*Math.PI/5), y+0.012];
      m.tri([cx,cy,y+0.012], P(2*k,0.25), P(2*k+1,0.095), "#ffdd00"); m.tri([cx,cy,y+0.012], P(2*k+1,0.095), P(2*k+2,0.25), "#ffdd00"); } }
  }
  // Cây
  let id = 0;
  const tree = (x,y) => { id++; const s = 0.8 + rnd(id)*0.6;
    m.use("white").tube([[x,0,y],[x+0.05,1.2*s,y],[x,2*s,y]], [0.17*s,0.12*s,0.07*s], "#6e533b", 8);
    m.use("leaf");
    for (let k = 0; k < 4; k++) m.blob([x+(rnd(id*7+k)-0.5)*1.5*s, (2.2+rnd(id*11+k)*1.2)*s, y+(rnd(id*13+k)-0.5)*1.5*s], 0.95*s, 0.85*s, 0.95*s, ["#ffffff","#e4f2d0","#c9e0b8"][(id+k)%3], id+k, 0.22, 10);
  };
  for (let x = -16; x < W+20; x += 2.9) { tree(x+rnd(x*3)*1.2, -5.2-rnd(x)*2.5); tree(x+1.4, H+5+rnd(x*5)*2.5); }
  for (let y = -3; y < H+5; y += 3.1) { tree(-10-rnd(y)*2, y); tree(W+12+rnd(y*2)*2, y); }
  // Nhà xưởng, khán đài
  for (let i = 0; i < 9; i++) {
    const x = -30 + i*9, h = 4 + rnd(i*5)*5, col = ["#efe3c8","#cfdbe6","#e6cfc8","#dfe3d5"][i%4];
    for (const [y0,y1] of [[-19,-13],[H+13,H+19]]) { m.use("facade").box(x,x+7,0,h,y0,y1,col); m.use("concrete").box(x-0.2,x+7.2,h,h+0.3,y0-0.2,y1+0.2,"#8f8a84"); }
  }
  for (let j = -2; j < 5; j++) for (const x of [-22, W+24]) { const h = 3.5+rnd(j*3+x)*4; m.use("facade").box(x-3,x+3,0,h,j*7,j*7+5.5, j%2 ? "#d9ddd2" : "#e4d6c0"); }
  }
  // Đồi xa
  m.use("leaf");
  for (let i = 0; i < 18; i++) { const a = i/18*2*Math.PI; const far = L.course ? 175 : 95; m.blob([W/2+Math.cos(a)*far, -3, H/2+Math.sin(a)*far], far/4, 9+rnd(i)*9, far/4, "#9bb79a", i, 0.08, 12); }
  return m;
}

export { buildStatic };
