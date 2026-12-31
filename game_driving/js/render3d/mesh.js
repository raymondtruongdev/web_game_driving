const V3 = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]],
  norm:a=>{ const l=Math.hypot(...a)||1; return [a[0]/l,a[1]/l,a[2]/l]; },
};
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
const SUN = V3.norm([-0.45, 0.78, 0.42]);
const lerp = (a,b,t) => a + (b-a)*t;
/* --- Lưới: gom theo vân (texture). mat > 0: độ bóng, 0: mờ, -1: tự phát sáng, -2: nội thất, -3: trời --- */
const TILE = { white:1, asphalt:10, grass:5, concrete:3, leaf:1.6, facade:3, leather:0.35 };
function Mesh() { this.g = {}; this.t = "white"; this.m = 0; }
Mesh.prototype.use = function(t = "white", m = 0) { this.t = t; this.m = m; return this; };
Mesh.prototype.vert = function(p, n, col, uv) {
  if (!uv) { const k = TILE[this.t] || 1, a = n.map(Math.abs);
    uv = a[1] >= a[0] && a[1] >= a[2] ? [p[0]/k, p[2]/k] : a[0] > a[2] ? [p[2]/k, p[1]/k] : [p[0]/k, p[1]/k]; }
  (this.g[this.t] || (this.g[this.t] = [])).push(p[0],p[1],p[2], n[0],n[1],n[2], col[0],col[1],col[2], uv[0],uv[1], this.m);
};
Mesh.prototype.tri = function(a,b,c,col,uv,ns) {
  const n = V3.norm(V3.cross(V3.sub(b,a), V3.sub(c,a))), k = rgb(col);
  [a,b,c].forEach((p,i) => this.vert(p, ns ? ns[i] : n, k, uv && uv[i]));
};
Mesh.prototype.quad = function(a,b,c,d,col,uv) {
  this.tri(a,b,c,col, uv && [uv[0],uv[1],uv[2]]); this.tri(a,c,d,col, uv && [uv[0],uv[2],uv[3]]);
};
Mesh.prototype.box = function(x0,x1,y0,y1,z0,z1,col) {
  const p = (i,j,k) => [i?x1:x0, j?y1:y0, k?z1:z0];
  this.quad(p(0,0,0),p(1,0,0),p(1,1,0),p(0,1,0),col); this.quad(p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1),col);
  this.quad(p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0),col); this.quad(p(1,0,0),p(1,0,1),p(1,1,1),p(1,1,0),col);
  this.quad(p(0,1,0),p(1,1,0),p(1,1,1),p(0,1,1),col); this.quad(p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1),col);
};
// Mặt cong: lưới điểm rows[i][j], pháp tuyến được làm mượt
Mesh.prototype.loft = function(rows, col, closed) {
  const R = rows.length, C = rows[0].length, cl = (i,n) => Math.max(0, Math.min(n-1, i));
  const N = rows.map((row,i) => row.map((p,j) => {
    const a = V3.sub(rows[cl(i+1,R)][j], rows[cl(i-1,R)][j]);
    const b = closed ? V3.sub(row[(j+1)%C], row[(j+C-1)%C]) : V3.sub(row[cl(j+1,C)], row[cl(j-1,C)]);
    return V3.norm(V3.cross(a,b));
  }));
  const k = rgb(col);
  for (let i = 0; i < R-1; i++) for (let j = 0; j < (closed ? C : C-1); j++) {
    const j1 = (j+1)%C;
    for (const [a,b] of [[i,j],[i+1,j],[i+1,j1],[i,j],[i+1,j1],[i,j1]]) this.vert(rows[a][b], N[a][b], k);
  }
};
// Ống tròn đi qua các điểm
Mesh.prototype.tube = function(pts, r, col, seg = 10) {
  const rows = pts.map((p,i) => {
    const f = V3.norm(V3.sub(pts[Math.min(i+1,pts.length-1)], pts[Math.max(i-1,0)]));
    const s = V3.norm(V3.cross(f, Math.abs(f[1]) > 0.9 ? [1,0,0] : [0,1,0])), q = V3.cross(f,s);
    const rr = Array.isArray(r) ? r[i] : r;
    return Array.from({length:seg}, (_,j) => { const a = j/seg*2*Math.PI; return V3.add(p, V3.add(V3.mul(s, rr*Math.cos(a)), V3.mul(q, rr*Math.sin(a)))); });
  });
  this.loft(rows, col, true);
  return this;
};
Mesh.prototype.blob = function(c, rx, ry, rz, col, seed = 0, rough = 0, seg = 12) {
  const rows = [];
  for (let i = 0; i <= seg; i++) {
    const t = i/seg*Math.PI;
    rows.push(Array.from({length:seg}, (_,j) => {
      const a = j/seg*2*Math.PI, k = 1 + (i && i < seg ? rough*Math.sin(seed + i*2.7 + j*4.3)*Math.cos(seed*3 + j*1.9) : 0);
      return [c[0] + rx*k*Math.sin(t)*Math.cos(a), c[1] + ry*k*Math.cos(t), c[2] + rz*k*Math.sin(t)*Math.sin(a)];
    }));
  }
  this.loft(rows, col, true);
};
// Đa giác nằm ngang (toạ độ mặt bằng [x,y]) và khối lăng trụ
Mesh.prototype.flat = function(pts,h,col) { for (let i=1;i<pts.length-1;i++) this.tri(...[pts[0],pts[i],pts[i+1]].map(p=>[p[0],h,p[1]]),col); };
Mesh.prototype.prism = function(pts,h0,h1,col) {
  this.flat(pts,h1,col);
  pts.forEach((a,i) => { const b = pts[(i+1)%pts.length]; this.quad([a[0],h0,a[1]],[b[0],h0,b[1]],[b[0],h1,b[1]],[a[0],h1,a[1]],col); });
};
// Gộp lưới hệ xe vào lưới thế giới
Mesh.prototype.append = function(src, p) {
  const c = Math.cos(p.h), s = Math.sin(p.h);
  for (const [k, d] of Object.entries(src.g)) {
    const out = this.g[k] || (this.g[k] = []);
    for (let i = 0; i < d.length; i += 12)
      out.push(p.x + d[i]*c - d[i+2]*s, d[i+1], p.y + d[i]*s + d[i+2]*c, d[i+3]*c - d[i+5]*s, d[i+4], d[i+3]*s + d[i+5]*c,
               d[i+6], d[i+7], d[i+8], d[i+9], d[i+10], d[i+11]);
  }
};

export { V3, rgb, SUN, lerp, TILE, Mesh };
