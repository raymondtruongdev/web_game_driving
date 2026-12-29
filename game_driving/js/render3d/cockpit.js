import { D2R } from "../core/vehicle.js";
import { cabin } from "./car.js";
import { V3, lerp } from "./mesh.js";

/* --- Khoang lái --- */
function buildCockpit(m, spec, sw) {
  const C = cabin(spec), w = spec.W/2, B = C.belt, H = C.roof, cw = C.cowl, E = C.eye, wi = w-0.17;
  const wide = (profile, v0, v1, col) => m.loft([0,0.04,0.3,0.5,0.7,0.96,1].map(k => profile.map(([u,z]) => [u, z, lerp(v0,v1,k)])), col);
  // Táp-lô
  m.use("leather", -2);
  wide([[cw+0.02,B-0.02],[cw-0.08,B+0.005],[cw-0.26,B-0.005],[cw-0.37,B-0.04],[cw-0.4,B-0.09]], -w+0.07, w-0.07, "#35373d");
  wide([[cw-0.4,B-0.09],[cw-0.38,B-0.2],[cw-0.42,B-0.3],[cw-0.34,B-0.5],[cw-0.2,0.3]], -w+0.07, w-0.07, "#282a2f");
  m.use("white", -2);
  wide([[cw-0.402,B-0.095],[cw-0.41,B-0.108]], -w+0.09, w-0.09, "#aab0ba");       // nẹp kim loại
  // Mái che đồng hồ
  m.use("leather", -2).loft([cw-0.46, cw-0.4, cw-0.28].map((u,i) => Array.from({length:15}, (_,j) => { const a = j/14*Math.PI;
    return [u, B-0.07 + Math.sin(a)*(0.092-i*0.025), E[2] - Math.cos(a)*(0.215+i*0.004)]; })), "#24262a");
  // Đồng hồ và màn hình giữa
  const panel = (tex, u, z, v, hw, hh, lean = 0.02, crop = 0) => { m.use(tex, -1).quad([u,z-hh,v-hw],[u,z-hh,v+hw],[u+lean,z+hh,v+hw],[u+lean,z+hh,v-hw], "#ffffff", [[0,1-crop],[1,1-crop],[1,crop],[0,crop]]); };
  panel("cluster", cw-0.425, B-0.08, E[2], 0.19, 0.072);
  m.use("white", 0.5).box(cw-0.445,cw-0.41,B-0.2,B+0.005,-0.125,0.175,"#0c0d0f");
  panel("screen", cw-0.449, B-0.098, 0.025, 0.135, 0.092, 0.004);
  // Cửa gió
  for (const v of [-w+0.17, 0.25, 0.36, w-0.17]) {
    const u = cw-0.4, z = B-0.165;
    m.use("white", 0.9).tube(Array.from({length:17}, (_,i) => [u-0.012, z+0.047*Math.sin(i/16*2*Math.PI), v+0.047*Math.cos(i/16*2*Math.PI)]), 0.007, "#8e949e", 6);
    m.use("white", -2).blob([u+0.01,z,v], 0.015, 0.042, 0.042, "#0b0c0e");
    for (const dz of [-0.018,0,0.018]) m.box(u-0.014,u-0.008,z+dz-0.003,z+dz+0.003,v-0.036,v+0.036,"#4a4e55");
  }
  // Cần số, bệ giữa
  m.use("leather", -2).box(E[0]-0.25,cw-0.36,0.3,0.62,-0.1,0.14,"#26282d");
  m.use("white", 0.7).tube([[E[0]+0.3,0.6,0.02],[E[0]+0.28,0.74,0.02]], 0.018, "#777d86");
  m.use("leather", -2).blob([E[0]+0.28,0.76,0.02], 0.04, 0.035, 0.035, "#17181b");
  // Ốp cửa, bậu cửa
  for (const s of [-1,1]) {
    m.use("leather", -2).loft([C.tail, E[0]-0.2, E[0]+0.3, cw-0.3, cw].map(u => [[u,B+0.005,s*(w-0.06)],[u,B,s*(w-0.11)],[u,B-0.06,s*(w-0.14)],[u,B-0.22,s*(w-0.1)],[u,B-0.3,s*(w-0.16)],[u,0.3,s*(w-0.1)]]), "#2c2e33");
    m.use("white", -2).tube([[E[0]-0.2,B-0.012,s*(w-0.085)],[cw-0.02,B-0.008,s*(w-0.085)]], 0.014, "#0d0e10", 6);
    m.use("white", 0.9).box(E[0]+0.28,E[0]+0.42,B-0.14,B-0.115,s*(w-0.16),s*(w-0.12),"#6b7078");
  }
  // Cột A, B, C và viền kính
  m.use("leather", -2);
  for (const s of [-1,1]) {
    m.tube([[cw+0.02,B-0.02,s*(w-0.045)],[lerp(cw,C.roofF,0.5),lerp(B,H,0.53),s*(lerp(w-0.07,wi,0.5))],[C.roofF-0.02,H,s*wi]], [0.042,0.036,0.044], "#1d1f23", 8);
    m.tube([[E[0]-0.34,B-0.05,s*(w-0.07)],[E[0]-0.4,H,s*(wi-0.01)]], 0.06, "#1d1f23", 8);
    m.tube([[C.tail,B,s*(w-0.1)],[C.roofR,H,s*wi]], 0.11, "#232529", 8);
    m.tube([[C.roofF-0.02,H,s*wi],[(C.roofF+C.roofR)/2,H+0.012,s*wi],[C.roofR,H,s*wi]], 0.04, "#1d1f23", 8);
  }
  m.tube([[C.roofF-0.02,H,-wi],[C.roofF+0.015,H+0.008,0],[C.roofF-0.02,H,wi]], 0.028, "#1b1c20", 8);
  m.tube([[C.roofR,H,-wi],[C.roofR,H+0.01,0],[C.roofR,H,wi]], 0.04, "#1d1f23", 8);
  m.tube([[C.tail,B+0.01,-w+0.1],[C.tail,B+0.02,w-0.1]], 0.022, "#141518", 6);
  m.loft([C.roofR, lerp(C.roofR,C.roofF,0.5), C.roofF-0.02].map((u,i) => [-1,-0.6,0,0.6,1].map(k => [u, H+0.012+0.035*(1-k*k)*(i===1?1:0.5), k*wi])), "#4a4a4e");
  for (const s of [-1,1]) m.box(C.roofF-0.07,C.roofF-0.01,H-0.002,H+0.012,s*0.2,s*0.52,"#2c2d31");  // tấm che nắng
  // Gạt mưa
  m.use("white", 0.2).tube([[cw+0.07,B+0.0,-0.62],[cw+0.0,B+0.025,-0.02]], 0.009, "#0a0a0b", 6).tube([[cw+0.07,B+0.0,0.04],[cw+0.0,B+0.025,0.62]], 0.009, "#0a0a0b", 6);
  // Ghế
  m.use("leather", -2);
  for (const v of [E[2],-E[2]]) {
    const u = E[0]-0.27;
    m.loft([[0.42,u+0.06,0.24],[0.7,u,0.25],[B,u-0.05,0.23],[B+0.06,u-0.07,0.13]].map(([z,uu,hw]) => [[uu+0.05,z,v-hw],[uu-0.02,z,v-hw*0.6],[uu-0.03,z,v],[uu-0.02,z,v+hw*0.6],[uu+0.05,z,v+hw],[uu-0.12,z,v+hw*0.7],[uu-0.12,z,v-hw*0.7]]), "#33353b", true);
    m.blob([u-0.09,B+0.19,v], 0.06, 0.1, 0.12, "#3a3c43");
  }
  const bench = C.tail+0.22;
  m.box(bench,bench+0.13,0.45,B-0.05,-w+0.14,w-0.14,"#31333a");
  for (const v of [-0.45,0.45]) m.blob([bench+0.06,B+0.07,v], 0.06, 0.1, 0.13, "#3a3c43");
  m.box(C.tail,bench+0.02,B-0.07,B-0.04,-w+0.1,w-0.1,"#26282c");
  // Vô lăng
  const cen = [E[0]+0.5, E[1]-0.385, E[2]], tilt = 20*D2R, U = [Math.sin(tilt), Math.cos(tilt), 0], R = [0,0,1], F = [Math.cos(tilt), -Math.sin(tilt), 0];
  const at = (phi, rad, d = 0) => { const a = phi + sw*D2R; return V3.add(V3.add(cen, V3.mul(F,d)), V3.add(V3.mul(R, rad*Math.sin(a)), V3.mul(U, rad*Math.cos(a)))); };
  const rim = (a0, a1, r, col) => m.tube(Array.from({length:13}, (_,i) => at(lerp(a0,a1,i/12), 0.185)), r, col, 12);
  m.use("leather", -2); for (let k = 0; k < 4; k++) rim(k*Math.PI/2, (k+1)*Math.PI/2, 0.019, "#1c1d21");
  m.use("white", -2); rim(-0.055, 0.055, 0.021, "#d33a27");
  m.use("leather", -2);
  for (const a of [Math.PI/2+0.08, -Math.PI/2-0.08, Math.PI]) m.tube([at(a,0.05,0.02), at(a,0.11,0.01), at(a,0.182)], [0.028,0.022,0.017], "#26282d", 8);
  const disc = (r, d) => Array.from({length:18}, (_,i) => at(i/18*2*Math.PI, r, d));
  m.loft([disc(0.012,-0.04), disc(0.062,-0.028), disc(0.075,0.01), disc(0.06,0.05)], "#2b2d33", true);
  m.use("white", 0.9).tube(disc(0.022,-0.042).concat([at(0,0.022,-0.042)]), 0.004, "#c9ced6", 6);
  m.use("white", -2).tube([cen, V3.add(cen, V3.mul(F,0.25))], 0.04, "#101114");
}

export { buildCockpit };
