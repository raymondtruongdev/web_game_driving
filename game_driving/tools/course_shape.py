"""Sinh js/levels/course/shape.js: đường viền mặt đường, vạch, bó vỉa của bài thi liên tục.

Chạy lại sau khi đổi bố cục hoặc thông số xe:
    pip install shapely && python3 tools/course_shape.py && node tools/sahinh.mjs

Bố cục viết theo bản đồ người chơi nhìn thấy: X sang phải, Y xuống dưới (mét). Khi ghi ra file được đổi
sang toạ độ trong game: x = W - Y, y = X. Kích thước từng bài theo QCVN 15:2026/BCA, mục 2.1.15.
"""
import json, math, pathlib
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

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
h, hC, K = B["h"], C["h"], math.sqrt(.5)

# ----- Các trục đường (tim làn) -----
W, H = 113, 160                        # sân, >= 18.000 m2 (trung tâm loại 2)
DN, UP, LF, RT = 51.5, 55.5, 78, 82    # bốn làn qua ngã tư: đi xuống, đi lên, sang trái, sang phải
CX, CY = 53.5, 80
OL, IL, IB, OB = 7, 11, 149, 153       # đường hai chiều bên trái và bên dưới: làn ngoài, làn trong
TOP, END = 8, 134                      # cạnh trên; chỗ nối vào sân nhà điều hành
START, FIN = 107, 73                   # làn xuất phát, làn kết thúc
XB2, YZ = 87, 55; XB1 = XB2 + B["Lv"]  # đường vuông góc hạng B
XC2, YZC = 79.5, 50; XC1 = XC2 - C["Lv"]
XS, YS, YX = 18, 64, 50                # chữ S hạng B: tim lối vào, tâm cung đầu, đường ra
YSC = 44.3                             # tâm cung đầu chữ S hạng C
DOCK_B, DOCK_C1 = 126, 104             # tim ô ghép dọc hạng B, C1 (Hình 13)
PARK_B, PARK_C = 122, 100              # mép trên ô ghép ngang hạng B (Hình 14), C (Hình 15)
STOP = 9.4                             # vạch dừng cách tâm ngã tư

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
def close(g, r): return g.buffer(r, quad_segs=24).buffer(-r, quad_segs=24)      # bo góc lõm, lấp khe hẹp
def opening(g, r): return g.buffer(-r, quad_segs=24).buffer(r, quad_segs=24)    # bo góc lồi
def right_angles(q, half):
    """Đường vòng vuông góc (Hình 10): góc trong và góc ngoài đều bo nhỏ 0,5 m."""
    e = [(q[0][0], q[0][1]-2)] + q[1:-1] + [(q[-1][0], q[-1][1]+2)]
    return opening(close(strip(e, half), .5), .5).intersection(box(0, q[0][1], W, q[-1][1]))
def s_curve(x, y, d):
    """Đường vòng quanh co (Hình 12): hai cung 135°, đường nối tâm nghiêng 45°."""
    o1 = (x + d["Rm"], y); o2 = (o1[0] + d["Sqc"]*K, y - d["Sqc"]*K)
    return arc(o1, d["Rm"], 180, 315) + arc(o2, d["Rm"], 135, 0)
def bay(y, d): return box(UP+h-.01, y, UP+h+d["Rg"], y+d["Lg"])
def dock(yc, d):
    x0 = IL - h
    return (box(x0, yc-d["Rd"]/2-d["Ed"], x0+d["Ed"], yc+d["Rd"]/2+d["Ed"]),
            box(x0+d["Ed"]-.01, yc-d["Rd"]/2, x0+d["Ed"]+d["Ld"], yc+d["Rd"]/2))

# ----- Đường chạy hạng B theo thứ tự thi -----
rU = (START - XB1)/2 - 1e-6
to_z = path((START, END), (START, TOP, rU), (XB1, TOP, rU), (XB1, YZ-4))
zB = [(XB1, YZ-4), (XB1, YZ), (XB2, YZ), (XB2, YZ+8)]
to_cross = path((XB2, YZ+8), (XB2, LF, 7), (CX, LF))
sB = s_curve(XS, YS, B)
to_s = path((CX, LF), (XS, LF, 7), (XS, YS))
xe, ye = sB[-1]
rest = path((xe, ye), (xe, YX, 7), (DN, YX, 7), (DN, IB, 7), (IL, IB, 7), (IL, RT, 7), (UP, RT, 5.5), (UP, TOP, 7),
            (OL, TOP, 7), (OL, OB, 11), (UP, OB, 11), (UP, RT, 5.5), (FIN, RT, 7), (FIN, END))
route = clean(to_z + zB + to_cross + to_s + sB + rest)

# ----- Nhánh hạng C: mép ngoài thẳng hàng với làn B nên chỗ tách không có gờ -----
xc = XS - h + hC; sC = s_curve(xc, YSC, C); xce = sC[-1][0]; xcd = DN + h - hC; r = (xcd - xce)/2
sC_road = [(xc, YS-4.6), (xc, YSC)] + sC + [(xce, 24)] + arc((xce+r, 24), r, 180, 360) + [(xcd, YX)]
zC = [(XC1, YZC-6), (XC1, YZC), (XC2, YZC), (XC2, LF)]
topC = TOP - h + hC

def build(with_c):
    parts = [strip(p) for p in (to_z, to_cross, to_s, sB, rest)] + [box(FIN-h, END, START+h, 156)]
    if with_c:
        parts += [strip([(XS, YS+1), (XS, YS-4.7)]), strip([(DN, YX-h), (DN, CY)]), box(XB1, TOP-h, XB1+rU, TOP),
                  strip(sC_road, hC), strip(path((XB1+h, topC), (XC1, topC, 7), (XC1, YZC-6)), hC), strip([(XC2, 60), (XC2, LF)], hC)]
    g = close(unary_union(parts), 1.5)
    arms = unary_union([box(CX-2-h, CY-13, CX+2+h, CY+13), box(CX-13, CY-2-h, CX+13, CY+2+h)])
    g = unary_union([g, close(arms, 5).intersection(box(CX-13, CY-13, CX+13, CY+13)), right_angles(zB, h),
                     *dock(DOCK_B, B), bay(PARK_B, B)])
    if with_c:
        tee = unary_union([box(XC2-hC, LF-h-7, XC2, LF), box(XC2-hC-7, LF-h, XC2, LF)])
        g = unary_union([g, close(tee, 5), right_angles(zC, hC).intersection(box(0, 0, W, LF)), *dock(DOCK_C1, C1), bay(PARK_C, C)])
    g = g.buffer(.01, join_style=2).buffer(-.01, join_style=2)
    assert g.geom_type == "Polygon" and all(Polygon(i).area > 3 for i in g.interiors)
    return g
road, roadB = build(True), build(False)

mid = (OL + IL)/2
dividers = [[(CX, 18.7), (CX, CY-STOP)], path((CX, CY+STOP), (CX, (IB+OB)/2, 9), (mid, (IB+OB)/2, 9), (mid, 83)),
            [(CX-STOP, CY), (19.5, CY)], [(CX+STOP, CY), (71.4, CY)]]
zones = [("B", g.intersection(road)) for g in (strip(sB), right_angles(zB, h), dock(DOCK_B, B)[1], bay(PARK_B, B))] \
      + [("C", g.intersection(road)) for g in (strip(sC, hC), right_angles(zC, hC).intersection(box(0, 0, W, LF-h)), dock(DOCK_C1, C1)[1], bay(PARK_C, C))]

# ----- Ghi file -----
game = lambda pts: [[round(H - y, 3), round(x, 3)] for x, y in pts]
def rings(g):
    g = g.simplify(.008)
    return [game(list(q.coords)[:-1]) for q in (g.exterior, *g.interiors)]
data = dict(
    car=CAR, w=H, h=W, road=rings(road), roadB=rings(roadB),
    lines=rings(road.buffer(.05, join_style=2)),    # vạch rộng 0,1 m nằm sát ngoài phần đường được chạy
    kerbs=rings(road.buffer(.3, quad_segs=16)),     # tim bó vỉa rộng 0,2 m, cách mép vạch 0,1 m
    dividers=[game(LineString(p).simplify(.008).coords) for p in dividers],
    zones=[dict(cls=c, rings=rings(g)) for c, g in zones],
    route=game(LineString(route).simplify(.008).coords),
    # Mốc cho layout.js, đã đổi sang toạ độ game (làn ngang trên bản đồ thành x, làn dọc thành y)
    at=dict(cx=H-CY, cy=CX, sb=H-RT, nb=H-LF, wb=DN, eb=UP, top=H-TOP, start=START, fin=FIN, gear=OL, dock=IL, sIn=[H-YS, XS], sOut=[H-ye, xe],
            z=XB1, zC=XC1, stop=STOP, dockB=H-DOCK_B, park=H-PARK_B-B["Lg"], hC=hC, truck=TRUCK["L"]))
out = pathlib.Path(__file__).parent.parent/"js/levels/course/shape.js"
out.write_text("// Sinh tự động bởi tools/course_shape.py, đừng sửa tay. Đơn vị mét, toạ độ trong game.\nexport const SHAPE = {\n"
    + "".join(f"  {k}:{json.dumps(v, separators=(',', ':'))},\n" for k, v in data.items()) + "};\n")
print(out.name, out.stat().st_size, "byte; đường chạy", round(LineString(route).length), "m;", sum(map(len, data["road"])), "đỉnh")
