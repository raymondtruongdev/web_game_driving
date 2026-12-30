# Các phép tính trong game tập lái

Ghi lại công thức, con số đang dùng và lý do, để sau này sửa không phải tính lại từ đầu. Đổi con số trong code thì cập nhật file này.

Đường dẫn code tính từ `game_driving/`.

## 1. Hệ toạ độ

| Hệ | Trục | Dùng ở |
| :--- | :--- | :--- |
| Sân (2D) | x sang Đông, y xuống Nam, góc `h` tính từ trục x, dương là quay phải | `core/`, `levels/` |
| Xe (2D) | `u` dọc về đầu xe, `v` ngang sang phải, gốc ở **tâm cầu sau** | `core/vehicle.js` |
| Xe (3D) | x tới trước, y lên cao, z sang phải, gốc ở mặt đường dưới tâm cầu sau | `render3d/` |

Đơn vị: mét, radian. Riêng góc vô lăng tính bằng độ, dương là đánh phải.

## 2. Xe

Thông số ở `CARS.sedan` (`core/vehicle.js`), gần đúng theo sedan kiểu Vios:

| Ký hiệu | Ý nghĩa | Giá trị |
| :--- | :--- | :--- |
| `L`, `W` | dài, rộng | 4,43 m; 1,73 m |
| `wb` | chiều dài cơ sở | 2,55 m |
| `tr` | vệt bánh | 1,48 m |
| `fo`, `ro` | nhô đầu, nhô đuôi (`ro = L − wb − fo`) | 0,89 m; 0,99 m |
| `turn` | bán kính quay vòng nhỏ nhất, đo ở bánh trước phía ngoài | 5,1 m |
| `lock` | vô lăng đánh hết một bên | 540° |
| `tyre` | bề rộng lốp | 0,185 m |

Đầu xe (cản trước) cách tâm cầu sau `F = wb + fo = 3,44 m`.

### 2.1. Góc lái

- Bán kính tâm cầu sau khi đánh hết lái: `Rmin = √(turn² − wb²) − tr/2 = 3,68 m`.
- Góc lái tương đương lớn nhất (mô hình xe đạp): `dmax = atan(wb / Rmin) = 34,7°`.
- Góc lái theo vô lăng, tỉ lệ thuận: `d = vô lăng / 540 · dmax`.
- Góc từng bánh trước (Ackermann), với `R = wb / tan(d)`: trái `atan(wb / (R + tr/2))`, phải `atan(wb / (R − tr/2))`. Đánh hết lái: bánh trong 41,0°, bánh ngoài 30,0°.

### 2.2. Di chuyển

Xe chạy đúng theo cung tròn trong mỗi bước, không cộng dồn sai số: với `k = tan(d) / wb` và quãng đường `s` (lùi là số âm):

```
h' = h + s·k
x' = x + (sin h' − sin h) / k
y' = y − (cos h' − cos h) / k
```

Khi `k` gần 0 thì chạy thẳng.

### 2.3. Ga, phanh, dốc

`simulation.js`, mỗi bước 1/120 giây:

| Thao tác | Gia tốc (m/s²) |
| :--- | :--- |
| Đạp ga | tăng 1,5 |
| Nhả ga, xe trôi | giảm 0,8 |
| Bấm phím ngược chiều đang chạy | giảm 3 |
| Đạp phanh hoặc số P | giảm 4 |

- Trên dốc, không ga, không phanh, không ở số P: vận tốc giảm thêm `9,8 · sin(độ dốc) · 0,5` mỗi giây, nên xe tụt. Hệ số 0,5 được chọn để tụt chậm vừa phải.
- Dốc: lên 15 m, đỉnh 10 m, xuống 15 m, cao 1,5 m, tức độ dốc 10%. Độ nghiêng của xe lấy từ chênh lệch độ cao giữa cầu trước và cầu sau chia cho `wb`.

## 3. Kích thước bài thi

Theo QCVN 15:2026/BCA, hạng B, với `a` = dài xe, `b` = rộng xe. Số đo là khoảng trống giữa hai vạch. Hàm `dims()` ở `core/level.js` và `tools/course_shape.py` phải khớp nhau.

| Ký hiệu | Ý nghĩa | Công thức | Xe đang dùng |
| :--- | :--- | :--- | :--- |
| `Bv` | bề rộng làn | 2,2·b | 3,81 m |
| `Lv` | đoạn giữa của đường vuông góc | 2·a | 8,86 m |
| `Bvb` | bề rộng vệt bánh xe | lốp + 0,2 | 0,385 m |
| `Rn` | bán kính ngoài chữ S | turn + 1,2 | 6,30 m |
| `Rtr` | bán kính trong chữ S | Rn − Bv | 2,49 m |
| `Ld × Rd` | ô ghép dọc | (a + 1) × (b + 0,6) | 5,43 × 2,33 m |
| `Ed` | bề rộng ngách ghép dọc | 1,2·a | 5,32 m |
| `Lg × Rg` | ô ghép ngang | 1,5·a × 1,25·b | 6,65 × 2,16 m |

Ô ghép ngang của hạng C dài `5·a/3`. Xe C1 (6,2 × 2,0 m) và C (8 × 2,3 m) là xe mẫu tự chọn. Vị trí tương đối giữa các bài ước theo ảnh sân thật.

Đổi bố cục hoặc thông số xe thì chạy lại, trong `game_driving/`:

```sh
python3 tools/course_shape.py && node tools/sahinh.mjs
```

## 4. Đè vạch và leo vỉa

`wheelOut()` ở `core/level.js`: lấy 4 góc phần lốp chạm đất của cả 4 bánh (dài 0,2 m, rộng bằng lốp), tính khoảng cách mỗi điểm ra ngoài phần đường được chạy, rồi lấy số lớn nhất.

| Khoảng cách ra ngoài | Kết quả |
| :--- | :--- |
| trên 0,01 m | đè vạch |
| trên 0,2 m | leo vỉa hè, bị đình chỉ |

- Tính từ mép phần đường ra: vạch trắng rộng 0,1 m (0 đến 0,1), rồi bó vỉa rộng 0,2 m (0,2 đến 0,4). Vì vậy mức leo vỉa là 0,2 m.
- Đè vạch liền giữa hai làn được tính là đè vạch, không tính là leo vỉa.
- Va chạm dùng hình thân xe cộng hai hộp gương hông. Vị trí gương lấy theo `MIRROR_BACK`, nên đổi vị trí gương là đổi cả va chạm.

## 5. Chấm điểm

`levels/course/exam.js`, theo Phụ lục III Thông tư 108/2026/TT-BCA.

- **Khoảng cách dừng:** từ cản trước tới tim vạch, chiếu theo hướng chạy: `(vạch.x − đầu.x)·cos(h) + (vạch.y − đầu.y)·sin(h)`. Dương là chưa tới vạch.
- **Mức cho phép:** 0,5 m ở bài 2, 3, 9. Ở ngã tư dùng 1 m, vì thông tư ghi cả 500 mm (các bước thực hiện) lẫn 1000 mm (yêu cầu đạt được).
- **Đã dừng:** tốc độ dưới 0,03 m/s liên tục hơn 0,4 giây.
- **Vệt bánh xe:** lấy độ lệch lớn nhất của tâm bánh bên phải so với tim vệt. Quá `Bvb/2` là không qua vệt; quá `Bvb/2 − lốp/2` là đè vạch.
- **Ghép xe:** mọi góc thân xe nằm trong ô, và dừng 1 giây (0,4 giây để tính là đã dừng, cộng 0,6 giây giữ yên).
- **Đèn ngã tư:** chu kỳ 36 giây gồm xanh 15, vàng 3, đỏ 18. Hai trục lệch nhau 18 giây.
- **Tốc độ:** giới hạn 24 km/h, quá 3 giây thì trừ điểm. Bài 10 bỏ giới hạn giữa vạch xanh 1 và 3.

## 6. Canh vạch dừng bằng gương trái

Người lái canh như xe thật: khi mép dưới gương trái vừa trùng vạch thì dừng.

### 6.1. Công thức

Kẻ tia từ mắt `E` qua điểm `P` ở mép dưới gương tới mặt đường:

```
t                       = Ey / (Ey − Py)
đầu xe cách vạch        = Ex + (Px − Ex)·t − F
điểm canh lệch sang trái = −(Ez + (Pz − Ez)·t)
```

### 6.2. Số đang dùng

`cabin()` ở `render3d/car.js` và `MIRROR_BACK` ở `core/vehicle.js`:

| | x (tới trước) | y (cao) | z (ngang) |
| :--- | :--- | :--- | :--- |
| Mắt | 0,96 | 1,21 | −0,37 |
| Tâm gương trái | 1,68 (`wb − 0,87`) | 0,995 | −1,005 |

| Canh theo | Độ cao mép | Đầu xe cách vạch |
| :--- | :--- | :--- |
| Mép dưới vỏ gương | 0,889 m | **0,30 m** ở giữa (0,41 phía trong, 0,19 phía ngoài) |
| Mép dưới mặt kính | 0,913 m | 0,45 m ở giữa (0,57 phía trong, 0,34 phía ngoài) |

Mục tiêu khi chỉnh: theo mép vỏ khoảng 0,3 m; theo giữa mép kính không quá 0,5 m.

### 6.3. Độ nhạy

| Thay đổi 1 cm | Điểm canh |
| :--- | :--- |
| Mép dưới gương cao thêm | xa thêm khoảng 9 cm |
| Gương dời thêm về phía trước | xa thêm khoảng 4 cm |
| Mắt cao thêm | gần lại khoảng 6 cm |

### 6.4. Dùng được ở vạch nào

Điểm canh nằm cách tim xe 2,8 m về bên trái, nên vạch phải kẻ dài tới đó. Vạch bài 2, 3, 9 kẻ hết hai làn thì dùng được. Vạch ngã tư chỉ kéo sang trái 1,9 m nên không dùng được.

### 6.5. Phần chưa chắc

Vị trí mắt và gương là **ước lượng cho xe sedan, chưa đo trên xe thật**. Bản đầu đặt mắt cao 1,27 m và gương trước mắt 0,92 m, làm điểm canh rơi vào 1,04–1,20 m, canh theo là bị trừ điểm. Khi có số đo xe thật thì thay vào bảng 6.2 rồi tính lại.

## 7. Gương hông phản ánh lề đường

`render3d/mirrors.js`. Gương phải cho thấy bánh sau và bó vỉa để canh xe.

### 7.1. Dựng ảnh trong gương

Lấy điểm đối xứng của mắt qua mặt gương, rồi nhìn từ đó xuyên qua khung gương ra phía sau; ảnh lật trái phải. Gương lồi được làm gần đúng bằng cách kéo điểm nhìn lại gần gương `k` lần.

### 7.2. Tự canh góc gương

`aimSide()` tìm góc bằng cách chia đôi, lặp 6 lượt vì các góc ảnh hưởng nhau. Toạ độ trên gương: ngang 0 là giữa, 1 là mép trong; dọc −1 là mép dưới, 1 là mép trên.

| Mục tiêu | Hằng số | Giá trị |
| :--- | :--- | :--- |
| Sườn xe nằm ở phía trong | `MIRROR_FLANK` | 0,6 |
| Chỗ bánh sau chạm đất nằm gần mép dưới | `MIRROR_WHEEL` | −0,72 |
| Như trên, khi bật "Gương cụp xuống khi lùi" | `MIRROR_WHEEL_REVERSE` | −0,3 |
| Nửa góc nhìn ngang | `MIRROR_VIEW` | 25° |

Độ lồi: `k = tan(25°) · (khoảng cách từ mắt tới mặt phẳng gương) / (nửa bề ngang kính)`.

### 7.3. Kết quả

Mặt đường thấy được, tính từ sườn xe ra:

| Vị trí | Gương trái | Gương phải |
| :--- | :--- | :--- |
| Ngang bánh sau | 1,05 m | 0,55 m |
| Sau bánh sau 2 m | 2,25 m | 1,80 m |
| Sau bánh sau 5 m | 3,85 m | 3,05 m |
| Sau bánh sau 10 m | 6,60 m | 5,15 m |

Cách kiểm tra: chiếu một điểm trên mặt đường cạnh bánh sau vào gương; toạ độ nằm ngoài khoảng −1 đến 1 là không thấy. Bản đầu cho toạ độ dọc −2,56, tức bánh sau nằm hẳn ngoài gương.

## 8. Khung nhìn và ô gương phóng to

- Hướng nhìn mặc định: xoay phải 3°, cúi 11,5°. Góc này giữ được gương trái trong khung hình máy tính.
- Gương trái lệch 41° so với hướng thẳng, gương phải lệch 62° nên thường nằm ngoài khung. Khi đó ô gương phải tự hiện, thay cho động tác liếc mắt.
- Ô gương phóng to **không được che mép dưới vỏ gương trái**, vì mép ô sẽ thành điểm canh giả. Khi cầm ngang, đáy ô nằm ngay trên mép dưới mặt kính.

## 9. Sau khi sửa cần kiểm tra gì

| Đổi | Kiểm tra lại |
| :--- | :--- |
| Mắt hoặc vị trí gương | mục 6 và 7, vô lăng có che đồng hồ không (`wheelCenter`), va chạm khi ghép xe |
| Khung nhìn, ô gương phóng to | mép dưới gương trái còn thấy trên máy tính, điện thoại dọc và ngang |
| Thông số xe | chạy lại `course_shape.py`, rồi mục 2, 3, 6, 7 |
| Mức đè vạch, vẽ vạch và vỉa | mục 4: mức leo vỉa phải khớp vị trí bó vỉa được vẽ |
