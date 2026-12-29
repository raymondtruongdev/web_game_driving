import { outDist } from "../core/geometry.js";
import { D2R, toWorld } from "../core/vehicle.js";

function buildCourseScenery(m, L) {
  const rnd = i => { const x = Math.sin(i*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
  let id = 0;
  const tree = (x, y) => { id++; const s = 0.85 + rnd(id)*0.5;
    m.use("white").tube([[x,0,y],[x,2*s,y]], [0.18*s,0.09*s], "#6e533b", 6);
    m.use("leaf"); for (let k = 0; k < 3; k++) m.blob([x+(rnd(id*7+k)-0.5)*1.4*s, (2.3+rnd(id*11+k)*1.1)*s, y+(rnd(id*13+k)-0.5)*1.4*s], 1.05*s, 0.9*s, 1.05*s, ["#ffffff","#e4f2d0","#c9e0b8"][(id+k)%3], id+k, 0.2, 8);
  };
  for (let x = -8; x <= L.w+8; x += 13) for (let y = -8; y <= L.h+8; y += 13) {
    const px = x + rnd(x*7+y)*5, py = y + rnd(y*3+x)*5;
    const inside = px > 0 && px < L.w && py > 0 && py < L.h;
    if (outDist(L.region, px, py) > (inside ? 6 : 3) && !L.buildings.some(b => px > b.x0-2 && px < b.x1+2 && py > b.y0-2 && py < b.y1+2)) tree(px, py);
  }
  for (const b of L.buildings) { m.use("facade").box(b.x0,b.x1,0,b.h,b.y0,b.y1,"#efe3c8"); m.use("concrete").box(b.x0-0.4,b.x1+0.4,b.h,b.h+0.4,b.y0-0.4,b.y1+0.4,"#8f8a84"); }
  for (let i = 0; i < 14; i++) { const x = -20 + i*17, h = 5 + rnd(i*5)*7; for (const y of [-26, L.h+24]) m.use("facade").box(x,x+11,0,h,y,y+7,["#efe3c8","#cfdbe6","#e6cfc8"][i%3]); }
  // Mặt sau biển: tấm xám đặt ngay sau mặt chữ, để nhìn từ phía sau không thấy chữ ngược
  const back = (P, h, hw, z0, z1) => { const d = [Math.cos(h)*0.03, 0, Math.sin(h)*0.03]; m.use("white", 0.2).quad(...[[-hw,z0],[hw,z0],[hw,z1],[-hw,z1]].map(q => P(...q).map((v, i) => v + d[i])), "#9aa0a8"); };
  // Biển tên bài: bên phải đường, quay mặt về xe đang tới
  for (const [n,x,y,h,off] of L.boards) {
    const p = { x, y, h:h*D2R }, [px,py] = toWorld(p, 0, off || L.half+1.1), dir = [Math.cos(p.h), Math.sin(p.h)], rt = [-dir[1], dir[0]];
    const P = (u, z) => [px + rt[0]*u, z, py + rt[1]*u];
    m.use("white", 0.3).tube([[px,0,py],[px,1.3,py]], 0.05, "#70757d", 6);
    back(P, p.h, 1, 1.3, 2);
    m.use("boards", -1).quad(P(-1,1.3), P(1,1.3), P(1,2), P(-1,2), "#ffffff", [[0,n/12],[1,n/12],[1,(n-1)/12],[0,(n-1)/12]]);
  }
  // Biển chỉ hạng ở ngã rẽ
  for (const { x, y, h, row, off } of L.signs) {
    const rt = [-Math.sin(h*D2R), Math.cos(h*D2R)];
    const at = toWorld({ x, y, h:h*D2R }, 0, off || L.half+1.1), P = (u, z) => [at[0] + rt[0]*u, z, at[1] + rt[1]*u];
    m.use("white", 0.3).tube([[at[0],0,at[1]],[at[0],1.2,at[1]]], 0.06, "#70757d", 6);
    back(P, h*D2R, 1.3, 1.2, 2.2);
    m.use("classes", -1).quad(P(-1.3,1.2), P(1.3,1.2), P(1.3,2.2), P(-1.3,2.2), "#ffffff", [[0,(row+1)/5],[1,(row+1)/5],[1,row/5],[0,row/5]]);
  }
  // Người đi bộ đứng cạnh vạch
  const { x:px, y:py } = L.pedestrian;
  m.use("white", 0);
  for (const dx of [-0.11,0.11]) m.tube([[px+dx,0,py],[px+dx,0.85,py]], 0.08, "#2b3a55", 8);
  m.tube([[px,0.82,py],[px,1.45,py]], 0.2, "#e8622c", 10).blob([px,1.67,py], 0.14, 0.16, 0.14, "#d9a77f");
}

export { buildCourseScenery };
