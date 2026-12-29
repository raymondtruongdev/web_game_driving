"""Sinh js/levels/course/shape.js: đường viền mặt đường, vạch, bó vỉa của bài thi liên tục.

Chạy lại sau khi đổi bố cục hoặc thông số xe:
    pip install shapely && python3 tools/course_shape.py && node tools/sahinh.mjs

Toạ độ như trong game (mét, x sang Đông, y xuống Nam). Bố trí theo ảnh sân sát hạch thật do chủ repo cung cấp;
kích thước và chiều cua từng bài theo QCVN 15:2026/BCA, mục 2.1.15 (Hình 10, 12, 13, 14, 15).
"""
import json, math, pathlib
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union as union

# Xe sát hạch: sedan hạng B (khớp CARS.sedan trong vehicle.js), xe tải mẫu hạng C1 và C.
# QCVN 2.2.6, 2.2.7 chỉ cho mức tối thiểu: C1 từ 5,4 x 1,7 m, quay vòng 5,7 m; C từ 8 x 2,2 m, quay vòng 7,2 m.
CAR = dict(L=4.43, W=1.73, turn=5.1, tyre=.185)
TRUCK1 = dict(L=6.2, W=2.0, turn=6.5)
TRUCK = dict(L=8, W=2.3, turn=7.2)

def dims(c):
    d = dict(Bv=2.2*c["W"], Lv=2*c["L"], Rn=c["turn"]+1.2, Ld=c["L"]+1, Rd=c["W"]+.6, Ed=1.2*c["L"], Lg=1.5*c["L"], Rg=1.25*c["W"])
    d["h"] = d["Bv"]/2; d["Rm"] = d["Rn"] - d["h"]; d["Sqc"] = 2*d["Rm"]
    return d
B, C1, C = dims(CAR), dims(TRUCK1), dims(TRUCK)
C["Lg"] = 5*TRUCK["L"]/3                 # Hình 15: ghép ngang hạng C dài 5a/3 (hạng B là 3a/2)
h, hC, K, W2 = B["h"], C["h"], math.sqrt(.5), 2*B["Bv"]

# ----- Các trục đường (tim làn) -----
W, H = 160, 116
CX, CY, STOP = 76, 56, 9.4               # tâm ngã tư, vạch dừng cách tâm
SB, NB, WB, EB = 74, 78, 54, 58          # bốn làn qua ngã tư: xuống Nam, lên Bắc, sang Tây, sang Đông
OUT, INN = 7.5, 11.5                     # đường hai chiều phía trái và phía trên: làn ngoài, làn trong
XR, YS, YF = 151.4, 108.2, 76.5          # làn bên phải, làn xuất phát, làn kết thúc
YB, XZ = 86.6, 116.2; YB2 = YB + B["Lv"]             # đường vuông góc hạng B
YC, XZC = 65.3 + hC, 100; YC2 = YC + C["Lv"]         # đường vuông góc hạng C
XS, YS1, YP = 92.8, 36, 21.4             # chữ S hạng B: tim lối vào, tâm cung đầu; làn ngang dẫn vào
XSC, YSC = 112.5, 28                     # chữ S hạng C
XD, XD1, MOUTH = 32.3, 52, 4             # tim ngách ghép dọc hạng B, C1; đoạn loe ở miệng ngách
XPB, XPC = 36, 19.2                      # mép trái ô ghép ngang hạng B, C
top, right, bottom = OUT - h, XR + h, YS + h         # mép ngoài của sân
inner = right - W2                       # mép trong của đường hai làn bên phải

# ----- Hình học -----
def arc(c, r, t0, t1, n=48):
    a = [math.radians(t0 + (t1-t0)*i/n) for i in range(n+1)]
    return [(c[0] + r*math.cos(t), c[1] + r*math.sin(t)) for t in a]
def path(*v):
    """Đường gấp khúc; đỉnh giữa là (x, y, r) thì bo cung bán kính r."""
    unit = lambda p, q: ((q[0]-p[0])/math.dist(p[:2], q[:2]), (q[1]-p[1])/math.dist(p[:2], q[:2]))
    out = [v[0][:2]]
    for p, (x, y, r), n in zip(v, v[1:-1], v[2:]):
        u, w = unit(p, (x, y)), unit((x, y), n)
        s, e = (x-u[0]*r, y-u[1]*r), (x+w[0]*r, y+w[1]*r)
        c = (s[0]+w[0]*r, s[1]+w[1]*r)
        t0, t1 = (math.degrees(math.atan2(q[1]-c[1], q[0]-c[0])) for q in (s, e))
        out += arc(c, r, t0, t0 + (t1-t0+540) % 360 - 180)
    return out + [v[-1][:2]]
def clean(p): return [q for i, q in enumerate(p) if i == 0 or math.dist(q, p[i-1]) > 1e-3]
def strip(p, half=h): return LineString(clean(p)).buffer(half, cap_style=2, join_style=2, mitre_limit=3)
def close(g, r): return g.buffer(r, quad_segs=24).buffer(-r, quad_segs=24)      # bo góc đảo cỏ, lấp khe hẹp
def opening(g, r): return g.buffer(-r, quad_segs=24).buffer(r, quad_segs=24)    # bo góc mặt đường
def corner(x, y, r, sx, sy):
    """Phần nằm ngoài cung bán kính r ở góc (x, y); sx, sy = hướng từ tâm cung ra góc."""
    return box(min(x, x-sx*r), min(y, y-sy*r), max(x, x-sx*r), max(y, y-sy*r)).difference(Point(x-sx*r, y-sy*r).buffer(r, quad_segs=32))
def right_angles(q, half):
    """Đường vòng vuông góc (Hình 10): rẽ trái rồi rẽ phải, các góc bo nhỏ 0,5 m."""
    e = [(q[0][0]+2, q[0][1])] + q[1:-1] + [(q[-1][0]-2, q[-1][1])]
    return opening(close(strip(e, half), .5), .5).intersection(box(q[-1][0], 0, q[0][0], H))
def s_curve(x, y, d):
    """Đường vòng quanh co (Hình 12): cua trái rồi cua phải, hai cung 135°, đường nối tâm nghiêng 45°."""
    o1 = (x + d["Rm"], y); o2 = (o1[0] + d["Sqc"]*K, y + d["Sqc"]*K)
    return arc(o1, d["Rm"], 180, 45) + arc(o2, d["Rm"], 225, 360)
def extend(p): return [(p[0][0], p[0][1]-1)] + p + [(p[-1][0], p[-1][1]+1)]
def dock(x, y0, up, d):
    """Ghép xe dọc (Hình 13): ngách cụt rộng Ed, dài Ed + Rd + Ed, ô đỗ ở giữa bên trái theo chiều vào."""
    s, e = (-1 if up else 1), d["Ed"]/2
    y1, yb = y0 + s*(2*d["Ed"] + d["Rd"]), y0 + s*(d["Ed"] + d["Rd"]/2)
    a, b = x + s*(e - .01), x + s*(e + d["Ld"])
    return box(x-e, min(y0, y1), x+e, max(y0, y1)), box(min(a, b), yb-d["Rd"]/2, max(a, b), yb+d["Rd"]/2)
def mouth(x, y, up, d):
    s, e, r = (-1 if up else 1), d["Ed"]/2, MOUTH
    a = union([box(x-e, min(y, y+s*(r+1)), x+e, max(y, y+s*(r+1))), box(x-e-r-1, min(y, y-s*2), x+e+r+1, max(y, y-s*2))])
    return close(a, r).intersection(box(x-e-r-1, y-r-2, x+e+r+1, y+r+2))
def tee(x, half, y, r):                  # đường dọc nhập vào làn ngang có mép trên y
    return close(union([box(x-half, y-r-1, x+half, y+1), box(x-half-r-1, y, x+half+r+1, y+1)]), r)

# ----- Các bài -----
zB = [(XZ+9, YB), (XZ, YB), (XZ, YB2), (XZ-9, YB2)]
zC = [(XZC+9, YC), (XZC, YC), (XZC, YC2), (XZC-12, YC2)]
sB, sC = s_curve(XS, YS1, B), s_curve(XSC, YSC, C)
(xe, ye), (xce, yce) = sB[-1], sC[-1]
yd, yd1 = WB - h - MOUTH, INN + h + MOUTH            # miệng ngách ghép dọc
dockB, dockC1 = dock(XD, yd, True, B), dock(XD1, yd1, False, C1)
yr = EB + h + B["Bv"]                    # mép ngoài phần đường mở rộng trước ô ghép ngang
bayB, bayC = (box(x, yr-.01, x+d["Lg"], yr+d["Rg"]) for x, d in ((XPB, B), (XPC, C)))
recess = box(18, EB, 47.5, yr)

# ----- Đường chạy hạng B theo thứ tự thi (không gồm đoạn vào ngách, vào ô) -----
r1 = path((24, YS), (XR, YS, 7), (XR, YB, 7), zB[0])
r2 = path(zB[-1], (NB, YB2, 7), (NB, YP, 7), (XS, YP, 7), (XS, YS1))
r3 = path((xe, ye), (xe, WB, 7), (INN, WB, 7), (INN, INN, 7), (SB, INN, 7), (SB, EB, 7), (XR, EB, 7), (XR, OUT, 7), (OUT, OUT, 11),
          (OUT, EB, 11), (SB, EB, 5.5), (SB, YF, 7), (14, YF))
route = clean(r1 + zB + r2 + sB + r3)

# ----- Mặt đường -----
corners = union([corner(right, bottom, 8.9, 1, 1), corner(right, top, 8.9, 1, -1)])
lane2 = union([box(7, bottom-W2, right, bottom), box(inner, top, right, bottom), box(118, top, right, top+W2)]).difference(corners)
plaza = Polygon([(CX, OUT), (124, OUT), (122, top+W2), (XSC+hC, YSC), (XSC-hC, YSC), (108.6, 20.6), (101.5, 20.6), (XS+h, YS1), (XS-h, YS1), (XS-h, 24.6), (CX, 24.6)])
upper = close(union([plaza, lane2.intersection(box(0, 0, W, 60)), strip([(NB, 60), (NB, 20)]), strip([(SB, 20), (SB, 30)]), box(CX-2-h, 8, 80, 20)]), 3)
yard = [box(7, YF-h, 21, bottom), opening(box(10, 86.7, 66, 98.2), 5), box(7, YF-h, SB, YF-h+W2)]
cLane = [strip([(147, YC), zC[0]], hC), strip([zC[-1], (CX, YC2)], hC)]
base = close(union([strip(r1), strip(r2), strip(r3), lane2, *yard, *cLane, box(CX-2-h, CY, CX+2+h, YB2+h), box(CX-20, WB-h, XR-2, EB+h), box(CX-2-h, YB2-h, 90, YB2+h)]), 2)
base = base.difference(corner(CX-2-h, YB2+h, 10, -1, 1))
arms = union([box(CX-2-h, CY-13, CX+2+h, CY+13), box(CX-13, CY-2-h, CX+13, CY+2+h)])
cross = close(arms, 5).intersection(box(CX-13, CY-13, CX+13, CY+13))
rounded = [corner(inner, YC+hC, 6.8, 1, -1), corner(inner, YB-h, 6.8, 1, 1), corner(inner, YB+h, 6.8, 1, -1), corner(inner, bottom-W2, 6.8, 1, 1),
           corner(inner, top+W2, 7, 1, -1), corner(inner, WB-h, 7, 1, 1), corner(CX+2+h, YC2-hC, 8, -1, 1), corner(CX+2+h, YC2+hC, 3.4, -1, -1),
           corner(CX-2-h, YF-h+W2, 5.5, 1, -1)]
hatches = [box(inner, EB+h, right, YC-hC), box(7, EB+h, 18, YF-h),      # vùng gạch chéo cấm đi vào
           Polygon(arc((CX-7, OUT+9), 7, -60, 0) + [(CX, 16.5)] + arc((CX+7, OUT+9), 7, 180, 240)[1:])]
road = union([base, upper, cross, strip(extend(sB)), strip(extend(sC), hC), strip([(xce, yce), (xce, WB)], hC), strip([(xe, ye), (xe, WB-3)]),
              right_angles(zB, h), right_angles(zC, hC), *dockB, *dockC1, recess, bayB, bayC, mouth(XD, WB-h, True, B), mouth(XD1, INN+h, False, C1),
              tee(xce, hC, WB-h, 4), tee(xe, h, WB-h, 5), hatches[1], *rounded])
road = road.buffer(.01, join_style=2).buffer(-.02, join_style=2).buffer(.01, join_style=2)
assert road.geom_type == "Polygon" and all(Polygon(i).area > 15 for i in road.interiors)
assert strip(route).difference(road).area < .5
# Phần không dành cho hạng B: đi vào là sai hình
roadB = road.difference(union([strip(extend(sC), hC), strip([(xce, yce), (xce, WB-h)], hC), right_angles(zC, hC), box(XZC, YC-hC, inner, YC+hC),
                               box(NB+h, YC2-hC, XZC-11, YC2+hC), *dockC1, bayC, *hatches[:2]])).buffer(-.005).buffer(.005)
roadB = max(roadB.geoms, key=lambda g: g.area) if hasattr(roadB, "geoms") else roadB

# ----- Vạch và nền -----
m, mx, my = OUT + 2, right - W2/2, bottom - W2/2
solid = [path((CX, CY-STOP), (CX, m, 7), (m, m, 9), (m, CY, 9), (CX-STOP, CY)), [(83, m), (116, m)], [(CX, CY+STOP), (CX, 93)], [(CX+STOP, CY), (134, CY)]]
dashed = [path((36, my), (mx, my, 5), (mx, 68)), path((136, CY), (mx, CY, 5), (mx, top+W2/2, 5), (118, top+W2/2)), [(25, YF-h+W2/2), (66, YF-h+W2/2)]]
def dashes(p):
    l = LineString(p); return [(l.interpolate(s), l.interpolate(min(s+2, l.length))) for s in range(0, int(l.length), 4)]
stripes = union([strip([(k, 0), (k-H, H)], .28) for k in [i*1.7 for i in range(170)]])
zones = [("B", strip(sB)), ("B", right_angles(zB, h)), ("B", union(dockB)), ("B", union([box(33.5, EB+h, 47.5, yr), bayB])),
         ("C", strip(sC, hC)), ("C", right_angles(zC, hC)), ("C", union(dockC1)), ("C", union([box(18, EB+h, 33.5, yr), bayC]))] \
      + [("H", stripes.intersection(q)) for q in hatches]

# ----- Ghi file -----
pts = lambda p: [[round(x, 3), round(y, 3)] for x, y in p]
def rings(g):
    out = []
    for q in (g.geoms if hasattr(g, "geoms") else [g]):
        if q.geom_type == "Polygon" and q.area > .01:
            q = q.simplify(.008); out += [pts(list(r.coords)[:-1]) for r in (q.exterior, *q.interiors)]
    return out
data = dict(
    car=CAR, w=W, h=H, road=rings(road), roadB=rings(roadB),
    lines=rings(road.buffer(.05, join_style=2)),    # vạch rộng 0,1 m nằm sát ngoài phần đường được chạy
    kerbs=rings(road.buffer(.3, quad_segs=16)),     # tim bó vỉa rộng 0,2 m, cách mép vạch 0,1 m
    dividers=[pts(LineString(p).simplify(.008).coords) for p in solid],
    dashes=[pts([(a.x, a.y), (b.x, b.y)]) for p in dashed for a, b in dashes(p)],
    zones=[dict(cls=c, rings=rings(g.intersection(road))) for c, g in zones],
    route=pts(LineString(route).simplify(.008).coords),
    # Mốc cho layout.js
    at=dict(cx=CX, cy=CY, sb=SB, nb=NB, wb=WB, eb=EB, stop=STOP, out=OUT, inn=INN, xr=XR, start=YS, fin=YF, z=YB, zExit=[XZ-6.6, YB2], zC=YC, hC=hC,
            truck=TRUCK["L"], sLane=YP, sIn=[XS, YS1], sOut=pts([(xe, ye)])[0], dock=XD, dockC1=XD1, dockArea=pts(box(XD-B["Ed"]/2-B["Ld"], yd-13, XD+B["Ed"]/2, WB).exterior.coords)[:-1],
            dockBay=pts(dockB[1].exterior.coords)[:-1], parkBay=pts(bayB.exterior.coords)[:-1], off=yr + C["Rg"] - EB))
out = pathlib.Path(__file__).parent.parent/"js/levels/course/shape.js"
out.write_text("// Sinh tự động bởi tools/course_shape.py, đừng sửa tay. Đơn vị mét, toạ độ trong game.\nexport const SHAPE = {\n"
    + "".join(f"  {k}:{json.dumps(v, separators=(',', ':'))},\n" for k, v in data.items()) + "};\n")
print(out.name, out.stat().st_size, "byte; đường chạy", round(LineString(route).length), "m;", sum(map(len, data["road"])), "đỉnh")
