import { inTarget, updateAttitude } from "../core/level.js";
import { D2R, ackermann, rect, steerAngle } from "../core/vehicle.js";
import { dragView } from "../input.js";
import { courseLights, lightPhase } from "../levels/course/lights.js";
import { CAM, DIR, TX, TY, UP, camEye, guides, warpInto } from "./backcam.js";
import { buildBody, buildWheel, cabin } from "./car.js";
import { buildCabin, buildControls } from "./cockpit.js";
import { gl, glCv, tex } from "./gl.js";
import { Mesh, SUN, V3 } from "./mesh.js";
import { buildMirror, mirrorCamera, mirrorDefs } from "./mirrors.js";
import { buildStatic } from "./scenery.js";
import { drawCluster, drawCamSide, drawGearSelector, drawScreen, makeTextures } from "./textures.js";
import { G, car, keys, level, view as shared } from "../state.js";
import { $ } from "../ui/dom.js";

let prog, depthProg, loc = {}, dloc = {}, staticBufs = [], staticKey = "", screenKey = "", shadow = null, lightVP;
const dynPool = {}, markPool = {}, fbo = {};
function link(vs, fs) {
  const p = gl.createProgram();
  for (const [t,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  ["p","n","c","t","m"].forEach((a,i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p); return p;
}
function makeTarget(w, h, depthTex) {
  const f = gl.createFramebuffer(), t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  let depth = null;
  if (depthTex) {
    depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  } else {
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { f, t, depth, w, h };
}
function initGL() {
  prog = link(`attribute vec3 p,n,c; attribute vec2 t; attribute float m; uniform mat4 vp,md,lvp;
    varying vec3 col,nw,pw; varying vec2 uv; varying float mt; varying vec4 sp;
    void main(){ vec4 w=md*vec4(p,1.); pw=w.xyz; nw=(md*vec4(n,0.)).xyz; col=c; uv=t; mt=m; sp=lvp*w; gl_Position=vp*w; }`,
  `#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 col,nw,pw; varying vec2 uv; varying float mt; varying vec4 sp;
    uniform sampler2D tx, sh; uniform vec3 eye, sun; uniform float useShadow;
    float hash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    vec3 sky(vec3 d){
      vec3 k=mix(vec3(.80,.87,.94), vec3(.24,.48,.83), pow(clamp(d.y,0.,1.),.55));
      if(d.y>0.01){ vec2 q=d.xz/(d.y+.18)*1.6; float v=noise(q)*.55+noise(q*2.3)*.3+noise(q*5.1)*.15;
        k=mix(k, vec3(1.), smoothstep(.5,.82,v)*smoothstep(.01,.2,d.y)*.85); }
      return k + vec3(1.,.9,.7)*pow(max(dot(d,sun),0.),300.)*.8;
    }
    void main(){
      vec3 V=pw-eye; float dist=length(V); V/=dist;
      if(mt<-2.5){ gl_FragColor=vec4(sky(V),1.); return; }
      vec4 tc=texture2D(tx,uv); vec3 base=col*tc.rgb;
      if(mt<-0.5 && mt>-1.5){ gl_FragColor=vec4(base,1.); return; }
      vec3 N=normalize(nw); if(dot(N,V)>0.) N=-N;
      if(mt<-1.5){  // nội thất: ánh sáng dịu từ kính lái
        float l=.42+.34*clamp(N.y,0.,1.)+.22*max(dot(N,sun),0.)+.1*abs(N.z);
        float sheen=pow(1.-max(dot(N,-V),0.),3.)*.12;
        gl_FragColor=vec4(base*l+vec3(.55,.65,.8)*sheen,1.); return; }
      float lit=1.;
      if(useShadow>.5){ vec3 s=sp.xyz/sp.w*.5+.5;
        if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){ lit=0.;
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) lit+=step(s.z-.0022, texture2D(sh, s.xy+vec2(i,j)/2048.).r);
          lit/=9.; } }
      float dif=max(dot(N,sun),0.)*lit;
      vec3 amb=mix(vec3(.36,.34,.32), vec3(.52,.58,.68), N.y*.5+.5);
      vec3 c=base*(amb+vec3(1.,.95,.84)*dif*.78);
      if(mt>0.){ vec3 R=reflect(V,N); float fr=.06+.5*pow(1.-max(dot(N,-V),0.),4.);
        vec3 env=R.y>0. ? sky(R) : vec3(.3,.31,.32);
        c=mix(c, env, clamp(fr*mt,0.,.65)) + vec3(1.)*pow(max(dot(R,sun),0.),60.)*lit*mt*.6; }
      c=mix(c, vec3(.78,.85,.92), clamp((dist-25.)/150.,0.,.8));
      gl_FragColor=vec4(c,1.);
    }`);
  for (const u of ["vp","md","lvp","tx","sh","eye","sun","useShadow"]) loc[u] = gl.getUniformLocation(prog, u);
  for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
  gl.enable(gl.DEPTH_TEST);
  makeTextures();
  if (gl.getExtension("WEBGL_depth_texture")) {
    shadow = makeTarget(2048, 2048, true);
    depthProg = link(`attribute vec3 p; uniform mat4 vp,md; void main(){ gl_Position=vp*md*vec4(p,1.); }`, `void main(){ gl_FragColor=vec4(1.); }`);
    for (const u of ["vp","md"]) dloc[u] = gl.getUniformLocation(depthProg, u);
  }
  fbo.mirL = makeTarget(640, 480); fbo.mirR = makeTarget(640, 480); fbo.mirC = makeTarget(768, 252);
  fbo.camSrc = makeTarget(1536, 1002); fbo.camScreen = makeTarget(1280, 600);      // camera lùi: ảnh phẳng, rồi màn hình giữa
  for (const k in fbo) tex[k] = fbo[k].t;
}
// Đưa lưới lên GPU: mỗi vân một bộ đệm
function upload(pool, mesh, mode) {
  return Object.entries(mesh.g).map(([k,d]) => {
    const b = pool[k] || (pool[k] = gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), mode);
    return { buf:b, n:d.length/12, tex:k };
  });
}
function draw(list, model, skip, depthOnly) {
  for (const it of list) {
    if (skip && skip(it.tex)) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, it.buf);
    [[3,0],[3,12],[3,24],[2,36],[1,44]].forEach(([s,o],i) => gl.vertexAttribPointer(i, s, gl.FLOAT, false, 48, o));
    if (!depthOnly) gl.bindTexture(gl.TEXTURE_2D, tex[it.tex] || tex.white);
    gl.uniformMatrix4fv((depthOnly ? dloc : loc).md, false, model); gl.drawArrays(gl.TRIANGLES, 0, it.n);
  }
}
const IDENT = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const matMul = (a,b) => { const o = new Array(16); for (let c=0;c<4;c++) for (let r=0;r<4;r++) o[c*4+r] = a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; };
const frustum = (l,r,b,t,n,f) => [2*n/(r-l),0,0,0, 0,2*n/(t-b),0,0, (r+l)/(r-l),(t+b)/(t-b),-(f+n)/(f-n),-1, 0,0,-2*f*n/(f-n),0];
function viewMat(e, f, up) {
  const s = V3.norm(V3.cross(f, up)), u = V3.cross(s, f);
  return [s[0],u[0],-f[0],0, s[1],u[1],-f[1],0, s[2],u[2],-f[2],0, -V3.dot(s,e),-V3.dot(u,e),V3.dot(f,e),1];
}
// Ma trận xe: vị trí, hướng và độ nghiêng dọc khi lên/xuống dốc
function modelMat(p) {
  const c = Math.cos(p.h), s = Math.sin(p.h), ct = Math.cos(G.pitch), st = Math.sin(G.pitch);
  return [c*ct,st,s*ct,0, -c*st,ct,-s*st,0, -s,0,c,0, p.x,G.z,p.y,1];
}
function invModel(p) {
  const m = modelMat(p), t = [m[12],m[13],m[14]], col = i => [m[i*4],m[i*4+1],m[i*4+2]], a = col(0), b = col(1), d = col(2);
  return [a[0],b[0],d[0],0, a[1],b[1],d[1],0, a[2],b[2],d[2],0, -V3.dot(a,t),-V3.dot(b,t),-V3.dot(d,t),1];
}
const toWorld3 = (p, l) => { const m = modelMat(p); return [0,1,2].map(r => m[r]*l[0] + m[4+r]*l[1] + m[8+r]*l[2] + m[12+r]); };
let cabinBufs = [], cabinOf = null;
let roll = 0, lastPose = null, look = { yaw:3*D2R, h:57*D2R }, lookT = 0;
function render3d(now) {
  updateAttitude();
  const pane = $("drvPane"); if (!pane.clientHeight) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(pane.clientWidth*dpr), H = Math.round(pane.clientHeight*dpr);
  if (glCv.width !== W || glCv.height !== H) { glCv.width = W; glCv.height = H; }
  const key = $("selLevel").value + "|" + (level.from || "");
  if (key !== staticKey) { staticKey = key; staticBufs = upload(render3d.sp || (render3d.sp = {}), buildStatic(), gl.STATIC_DRAW); }
  if (lastPose) roll += ((G.p.x-lastPose.x)*Math.cos(G.p.h) + (G.p.y-lastPose.y)*Math.sin(G.p.h)) / 0.31;
  lastPose = G.p;
  drawCluster(); drawGearSelector();
  const sk = [Math.round(G.sw), key, G.gear, Math.round(Math.abs(G.v)*3.6), G.x?.ex].join("|");
  if (sk !== screenKey) { screenKey = sk; drawScreen($("chassis")); if (G.gear === "R") drawCamSide(); }
  const camOn = G.gear === "R" && $("cbCam").checked;      // như xe thật: vào số lùi thì màn hình giữa chuyển sang camera
  tex.screen = camOn ? fbo.camScreen.t : tex.screenUi;

  // Ô đích
  const mark = new Mesh(), t = level.target || { x:-999, y:-999, a:0, len:0.1, wid:0.1 }, q = rect(t.x,t.y,t.a,t.len,t.wid), inside = inTarget(level,car,G.p);
  if (level.course) for (const l of courseLights(level)) {
    const d = [Math.cos(l.h), Math.sin(l.h)], on = lightPhase(G.x.light, l.axis);
    mark.use("white", 0.3).tube([[l.x,0,l.y],[l.x,2.6,l.y]], 0.09, "#5d636c", 8);
    mark.box(l.x-0.2, l.x+0.2, 2.5, 3.6, l.y-0.2, l.y+0.2, "#17181b");
    ["r","y","g"].forEach((k,i) => mark.use("white", -1).blob([l.x - d[0]*0.22, 3.38 - i*0.33, l.y - d[1]*0.22], 0.13, 0.13, 0.13,
      on === k ? { r:"#ff3b30", y:"#ffcc00", g:"#35ff70" }[k] : "#2a2c30", 0, 0, 8));
  }
  mark.use("asphalt", 0).flat(q, 0.001, inside ? "#4dff9e" : "#56d3a6");
  mark.use("white", -1);
  q.forEach((a,i) => { const b = q[(i+1)%4], n = 24; for (let j = 0; j < n; j += 2) {
    const P = k => [a[0]+(b[0]-a[0])*k/n, 0.008, a[1]+(b[1]-a[1])*k/n]; mark.tube([P(j), P(j+1)], 0.022, "#6dffba", 4); } });
  const markList = upload(markPool, mark, gl.DYNAMIC_DRAW);

  // Xe người chơi
  const C = cabin(car), me = new Mesh(), d = steerAngle(car, G.sw), [dl,dr] = ackermann(car,d), tr = car.tr/2;
  if (cabinOf !== car) {                                 // vỏ xe và nội thất không đổi: dựng một lần, giữ trên GPU
    const fixed = new Mesh(); buildBody(fixed, car, "#d8432d"); buildCabin(fixed, car);
    cabinBufs = upload({}, fixed, gl.STATIC_DRAW); cabinOf = car;
  }
  buildControls(me, car, G.sw, G.gear);
  [[0,-tr,0],[0,tr,0],[car.wb,-tr,dl],[car.wb,tr,dr]].forEach(([u,v,a]) => buildWheel(me,u,v,a,roll));
  const mirrors = mirrorDefs();
  mirrors.forEach(md => buildMirror(me, md, car));
  const meList = [...cabinBufs, ...upload(dynPool, me, gl.DYNAMIC_DRAW)];
  const mm = modelMat(G.p), isMirror = k => k.startsWith("mir");

  // Bản đồ bóng đổ
  if (shadow) {
    const ctr = level.course ? [G.p.x, 0, G.p.y] : [level.w/2, 0, level.h/2], R = 24;
    const view = viewMat(V3.add(ctr, V3.mul(SUN,50)), V3.mul(SUN,-1), [0,0,-1]);
    lightVP = matMul([1/R,0,0,0, 0,1/R,0,0, 0,0,-2/99,0, 0,0,-101/99,1], view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.f); gl.viewport(0,0,shadow.w,shadow.h); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depthProg); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    gl.uniformMatrix4fv(dloc.vp, false, lightVP);
    draw(staticBufs, IDENT, null, true); draw(meList, mm, null, true);
    for (let i = 1; i < 5; i++) gl.enableVertexAttribArray(i);
  }
  gl.useProgram(prog);
  gl.uniform3fv(loc.sun, SUN); gl.uniform1f(loc.useShadow, shadow ? 1 : 0);
  gl.uniformMatrix4fv(loc.lvp, false, lightVP || IDENT);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadow ? shadow.depth : tex.white); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(loc.tx, 0); gl.uniform1i(loc.sh, 1);

  // Một lượt vẽ: cam đã là ma trận theo hệ xe
  const inv = invModel(G.p);
  const scene = (cam, eyeLocal, skip) => {
    const eye = toWorld3(G.p, eyeLocal);
    gl.clearColor(0.7,0.8,0.92,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(loc.vp, false, matMul(cam, inv)); gl.uniform3fv(loc.eye, eye);
    const dome = new Mesh(); dome.use("white", -3).blob(eye, 250, 250, 250, "#ffffff", 0, 0, 16);
    gl.depthMask(false); draw(upload(render3d.dome || (render3d.dome = {}), dome, gl.DYNAMIC_DRAW), IDENT); gl.depthMask(true);
    draw(staticBufs, IDENT); draw(markList, IDENT); draw(meList, mm, skip);
  };

  // Ảnh trong ba gương -> texture
  for (const md of mirrors) {
    const t2 = fbo[md.tex], cam = mirrorCamera(C.eye, md);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t2.f); gl.viewport(0,0,t2.w,t2.h);
    scene(cam.vp, cam.eye, isMirror);
  }
  if (camOn) drawBackCam(scene);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Mắt tài xế. Q/E liếc sang gương, A/D liếc ngang vai, Z quay đầu nhìn sau, kéo chuột nhìn quanh
  const dt = Math.min(0.1, (now - lookT)/1000 || 0); lookT = now;
  let yawT = 3*D2R + dragView.yaw, hT = 57*D2R, pitch = -11.5*D2R + dragView.pitch, eye = C.eye;
  const glance = keys.KeyQ||keys.Digit1 ? mirrors[0] : keys.KeyE||keys.Digit2 ? mirrors[1] : null;
  if (glance) { const to = V3.sub(glance.c, C.eye); yawT = Math.atan2(to[2], to[0]); hT = 25*D2R; }
  // A/D: liếc ngang vai ra cửa sổ bên trái, bên phải
  if (keys.KeyA||keys.Digit4) yawT = -75*D2R; else if (keys.KeyD||keys.Digit5) yawT = 72*D2R;
  if (keys.KeyZ||keys.Digit3) { yawT = 165*D2R; eye = [C.eye[0]-0.3, C.eye[1]+0.02, 0]; }
  const ease = 1 - Math.exp(-dt*14); look.yaw += (yawT-look.yaw)*ease; look.h += (hT-look.h)*ease;
  if (glance) pitch = -9*D2R;
  const f = [Math.cos(pitch)*Math.cos(look.yaw), Math.sin(pitch), Math.cos(pitch)*Math.sin(look.yaw)];
  // Khung hình không cao quá để cả hai gương nằm trong tầm nhìn; khi dùng cảm ứng thì dồn lên trên, chừa chỗ cho tay lái
  const vh = Math.min(H, Math.round(W/1.3)), vy = document.body.classList.contains("touch") ? H-vh : Math.round((H-vh)/2), asp = W/vh;
  const tanV = Math.max(Math.tan(27*D2R*Math.min(1, look.h/(57*D2R))), Math.min(Math.tan(41*D2R), Math.tan(look.h)/asp));
  const near = 0.05, ty = near*tanV, tx = ty*asp;
  gl.viewport(0,0,W,H); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST); gl.viewport(0,vy,W,vh); gl.scissor(0,vy,W,vh);
  const cam = matMul(frustum(-tx,tx,-ty,ty,near,400), viewMat(eye,f,[0,1,0]));
  scene(cam, eye);
  shared.project = p => { const [x, y, , q] = [0,1,2,3].map(r => cam[r]*p[0] + cam[4+r]*p[1] + cam[8+r]*p[2] + cam[12+r]); return q > 0 ? [(x/q+1)/2*W/dpr, (H - vy - (y/q+1)/2*vh)/dpr] : null; };

  // Gương phóng to (tuỳ chọn): dán lại texture gương lên góc màn hình
  const base = pane.getBoundingClientRect(), touch = document.body.classList.contains("touch");
  for (const md of mirrors) {
    const el = $(md.id), turned = ["KeyZ","Digit3","KeyA","Digit4","KeyD","Digit5"].some(k => keys[k]) || glance, at = shared.project(md.c);
    // Gương phải nằm ngoài tầm nhìn thẳng (xe thật cũng phải liếc sang): tự hiện ô gương phải
    const off = md.s > 0 && !turned && !(at && at[0] < pane.clientWidth - 30);
    const shut = touch && md.s && shared.shut[md.id], show = touch && md.s || off || ($("cbInset").checked && !(keys.KeyZ||keys.Digit3));
    el.style.display = show ? "" : "none"; el.classList.toggle("shut", !!shut);        // cảm ứng: tắt rồi thì còn nút nhỏ để mở lại
    if (!show) continue;
    /* Cảm ứng, màn hình ngang: ô gương trái nằm bên phải gương thật, không che mép dưới vỏ gương vì mép đó để canh vạch dừng */
    if (md.s < 0) {
      const wide = touch && W > H, still = !turned && !dragView.yaw && Math.abs(look.yaw - yawT) < 0.002;
      const edge = wide && still && [-1, 1].map(k => shared.project(V3.add(md.c, V3.mul(md.right, k*(md.w/2 + 0.03))))).filter(Boolean).map(p => p[0]);
      if (!wide) el.style.left = ""; else if (edge?.length) el.style.left = Math.round(Math.max(...edge) + 8) + "px";
    }
    if (shut) continue;
    const b = el.getBoundingClientRect(); if (!b.width) continue;      // cảm ứng: gương giữa không phóng to
    const x = Math.round((b.left-base.left)*dpr), y = Math.round((base.bottom-b.bottom)*dpr), w = Math.round(b.width*dpr), h = Math.round(b.height*dpr), e = Math.round(3*dpr);
    gl.viewport(x-e,y-e,w+2*e,h+2*e); gl.scissor(x-e,y-e,w+2*e,h+2*e); gl.clearColor(0.04,0.04,0.05,1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.viewport(x,y,w,h); gl.scissor(x,y,w,h); gl.clear(gl.DEPTH_BUFFER_BIT);
    const quad = new Mesh(); quad.use(md.tex, -1).quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],"#ffffff",[[0,0],[1,0],[1,1],[0,1]]);
    gl.uniformMatrix4fv(loc.vp, false, IDENT);
    draw(upload(render3d.quad || (render3d.quad = {}), quad, gl.DYNAMIC_DRAW), IDENT);
  }
  // Hình camera phóng to: cùng hình đang hiện trên màn hình giữa
  const camEl = $("cam"), camBig = camOn && shared.camBig; camEl.style.display = camBig ? "" : "none";
  if (camBig) {
    const b = camEl.getBoundingClientRect(), u = CAM_PART;
    const x = Math.round((b.left-base.left)*dpr), y = Math.round((base.bottom-b.bottom)*dpr), w = Math.round(b.width*dpr), h = Math.round(b.height*dpr), e = Math.round(3*dpr);
    gl.viewport(x-e,y-e,w+2*e,h+2*e); gl.scissor(x-e,y-e,w+2*e,h+2*e); gl.clearColor(0.04,0.04,0.05,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.viewport(x,y,w,h); gl.scissor(x,y,w,h);
    const quad = new Mesh(); quad.use("camScreen", -1).quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],"#ffffff",[[0,1],[u,1],[u,0],[0,0]]);
    gl.uniformMatrix4fv(loc.vp, false, IDENT);
    draw(upload(render3d.camQuad || (render3d.camQuad = {}), quad, gl.DYNAMIC_DRAW), IDENT);
  }
  gl.disable(gl.SCISSOR_TEST);
}
// Camera lùi: dựng cảnh từ chỗ gắn camera, bẻ cong thành ảnh góc rộng rồi vẽ vạch dẫn, tất cả vào texture của màn hình giữa
const CAM_PART = 460/640;                   // phần bề ngang màn hình dành cho hình camera
let warpBufs = null;
function drawBackCam(scene) {
  const E = camEye(car), n = 0.02, S = fbo.camSrc, D = fbo.camScreen, x1 = CAM_PART*2 - 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0,0,S.w,S.h);
  scene(matMul(frustum(-TX*n,TX*n,-TY*n,TY*n,n,300), viewMat(E, DIR, UP)), E);
  gl.bindFramebuffer(gl.FRAMEBUFFER, D.f); gl.viewport(0,0,D.w,D.h); gl.disable(gl.DEPTH_TEST);
  gl.uniformMatrix4fv(loc.vp, false, IDENT);
  if (!warpBufs) { const m = new Mesh(); warpInto(m.use("camSrc", -1), -1, x1); warpBufs = upload({}, m, gl.STATIC_DRAW); }
  draw(warpBufs, IDENT);
  const m = new Mesh(), asp = CAM.asp, at = ([X, Y]) => [-1 + (X+1)/2*(x1+1), -Y, 0]; m.use("white", -1);
  for (const { a, b, col, wd } of guides(car, G.sw)) {
    const dx = (b[0]-a[0])*asp, dy = b[1]-a[1], l = Math.hypot(dx, dy) || 1, ox = -dy/l*wd/asp, oy = dx/l*wd, ex = dx/l*wd/2/asp, ey = dy/l*wd/2;
    m.quad(...[[a[0]-ex+ox,a[1]-ey+oy],[b[0]+ex+ox,b[1]+ey+oy],[b[0]+ex-ox,b[1]+ey-oy],[a[0]-ex-ox,a[1]-ey-oy]].map(at), col);
  }
  m.use("camSide", -1).quad([x1,1,0],[1,1,0],[1,-1,0],[x1,-1,0],"#ffffff",[[0,1],[1,1],[1,0],[0,0]]);     // vẽ sau cùng, che phần vạch lố ra
  draw(upload(render3d.camLines || (render3d.camLines = {}), m, gl.DYNAMIC_DRAW), IDENT);
  gl.enable(gl.DEPTH_TEST);
}
if (gl) initGL();

export { prog, depthProg, loc, dloc, staticBufs, staticKey, screenKey, shadow, lightVP, dynPool, markPool, fbo, link, makeTarget, initGL, upload, draw, IDENT, matMul, frustum, viewMat, modelMat, invModel, toWorld3, roll, lastPose, look, lookT, render3d };
