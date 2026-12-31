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

- Tính từ mép phần đường ra: vạch mép rộng 0,1 m (0 đến 0,1), rồi bó vỉa rộng 0,3 m (0,2 đến 0,5). Vì vậy mức leo vỉa là 0,2 m.
- Đè vạch liền giữa hai làn được tính là đè vạch, không tính là leo vỉa.
- Va chạm dùng hình thân xe cộng hai hộp gương hông. Vị trí gương lấy theo `MIRROR_BACK`, nên đổi vị trí gương là đổi cả va chạm.

- Hình vẽ ở `render/ground.js`, dùng chung cho bản đồ và cảnh 3D: bó vỉa đỏ trắng (khoang đỏ 0,95 m, trắng 1,35 m), vạch mép vàng. QCVN 15:2026 mục 2.1.9 quy định vạch giới hạn **màu trắng**; để vàng theo ảnh chủ repo đưa, đổi hằng số `EDGE` là về trắng.
- Bài 1 và 2: góc lồi của bó vỉa bo tròn quanh góc đường nên vẫn cách đường 0,2 m; góc lõm giữ vuông vì cách chấm tính theo góc vuông.

## 5. Chấm điểm

`levels/course/exam.js`, theo Phụ lục III Thông tư 108/2026/TT-BCA.

- **Khoảng cách dừng:** từ cản trước tới tim vạch, chiếu theo hướng chạy: `(vạch.x − đầu.x)·cos(h) + (vạch.y − đầu.y)·sin(h)`. Dương là chưa tới vạch.
- **Mức cho phép:** 0,5 m ở bài 2, 3, 9. Ở ngã tư dùng 1 m, vì thông tư ghi cả 500 mm (các bước thực hiện) lẫn 1000 mm (yêu cầu đạt được).
- **Đã dừng:** tốc độ dưới 0,03 m/s liên tục hơn 0,4 giây.
- **Vệt bánh xe:** lấy độ lệch lớn nhất của tâm bánh bên phải so với tim vệt. Quá `Bvb/2` là không qua vệt; quá `Bvb/2 − lốp/2` là đè vạch.
- **Ghép xe:** mọi góc thân xe nằm trong ô, và dừng 1 giây (0,4 giây để tính là đã dừng, cộng 0,6 giây giữ yên).
- **Đèn ngã tư:** chu kỳ 36 giây gồm xanh 15, vàng 3, đỏ 18. Hai trục lệch nhau 18 giây.
- **Tốc độ:** giới hạn 24 km/h, quá 3 giây thì trừ điểm. Bài 10 bỏ giới hạn giữa vạch xanh 1 và 3.

- **Loại trực tiếp** (thông tư gọi là đình chỉ sát hạch): `disqualify()` tạm dừng bài và đồng hồ (`G.pause`), hiện bảng cho chọn tiếp tục hoặc dừng xem tổng kết; áp dụng cả chế độ Luyện tập và Thi. Va chạm nhà, xe trong sân cũng là loại trực tiếp. Leo vỉa: phải về lại trong làn (dưới 0,05 m) mới tính lần tiếp theo. Chế độ Thi xuống dưới 80 điểm thì báo một lần, vẫn cho đi tiếp. Thi thật thì dừng ngay ở lỗi đầu tiên.
- **Tổng kết:** mỗi lỗi ghi ở `G.x.faults` (`pts` = 0 là loại trực tiếp). Đạt khi còn từ 80 điểm và không bị loại lần nào.

### 5.1. Đếm lỗi ở bài tập lẻ (bài 1 đến 6)

`ui/faults.js`. Bốn loại: va chạm xe khác (tính cả xe máy), va chạm tường hoặc vật cản, bánh leo vỉa hè, bánh đè vạch. Bài nào không có loại đó thì không hiện.

- `level.solidOf` cùng thứ tự với `level.solids`, cho biết đang chạm vào gì; `hitIndex()` trả về số thứ tự.
- Còn tì vào vật cản thì chỉ tính một lần; rời ra hơn 0,6 giây rồi chạm lại thì tính thêm.
- Đè vạch: tính mỗi lần bánh đi từ ngoài vào vạch.
- Chế độ Luyện tập chỉ đếm. Chế độ Thi giữ luật cũ: va chạm hoặc leo vỉa là trượt, đè vạch trừ 5 điểm.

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

### 6.5. Cột A so với gương

Kính lái cong nên chân cột A lùi về sau so với mép trước kính ở giữa xe. `pillarFoot()` ở `render3d/cockpit.js` đặt chân cột trước tâm gương 0,25 m, kèm ốp tam giác đen ở góc cửa; bản cũ để cách 0,47 m nên gương trông tách rời khỏi cột. Muốn chỉnh tương quan này thì **dời chân cột, không dời gương**: gương dời 1 cm là điểm canh lệch 4 cm.

### 6.6. Phần chưa chắc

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
- Ô gương phóng to **không được che mép dưới vỏ gương trái**, vì mép ô sẽ thành điểm canh giả. Khi cầm ngang, hai ô nằm thấp ở vùng táp-lô để không che cảnh hai bên: ô trái nằm bên phải vỏ gương thật (`renderer.js` tính từ mép vỏ), ô phải nằm trên bàn đạp PHANH; màn hình thấp hơn 370 px (còn thanh địa chỉ) thì ô phải sang bên trái PHANH.

## 9. Sau khi sửa cần kiểm tra gì

| Đổi | Kiểm tra lại |
| :--- | :--- |
| Mắt hoặc vị trí gương | mục 6 và 7, vô lăng có che đồng hồ không (`wheelCenter`), va chạm khi ghép xe |
| Khung nhìn, ô gương phóng to | mép dưới gương trái còn thấy trên máy tính, điện thoại dọc và ngang |
| Vị trí, góc camera lùi | mục 11.2, và phép kiểm tra cuối mục 11.3 |
| Mắt, gương, nắp ca-pô, hoặc thông số xe | chạy lại `tools/tam-nhin.mjs 5` và `6`, cập nhật mục 10.3, 10.4, 10.5 và hướng dẫn hai bài |
| Thông số xe | chạy lại `course_shape.py`, rồi mục 2, 3, 6, 7 |
| Mức đè vạch, vẽ vạch và vỉa | mục 4: mức leo vỉa phải khớp vị trí bó vỉa được vẽ |

## 10. Dựng một bài mới từ ảnh hoặc mô tả

Mỗi bài mới phải tính như ngoài thực tế theo đủ các bước dưới đây, không ước bằng mắt. Ví dụ xuyên suốt là bài 5 (`level5()` ở `levels/practice.js`).

### 10.1. Các bước

1. **Đọc ảnh:** xe nào của mình, hướng ra, làn nào chạy chiều nào, vật gì đứng quanh. Đích phải nằm ở làn đúng chiều.
2. **Lấy kích thước thật** của từng xe (dài, rộng, cao, chiều dài cơ sở, nhô đầu) và khai báo trong `PARKED` ở `core/vehicle.js`. Va chạm, bản đồ 2D, hình 3D và ảnh trong gương đều lấy từ đó.
3. **Tìm tỉ lệ ảnh:** chia số điểm ảnh của xe cho kích thước thật. Xe cao hơn mặt đường nên trông to hơn; tỉ lệ ở mặt đường nhỏ hơn tỉ lệ đo trên nóc xe.
4. **Đổi mọi khoảng cách ra mét:** bước ô, bề rộng vạch, lối đi, vị trí lệch của từng xe trong ô.
5. **Chạy `node tools/tam-nhin.mjs <số bài>`** (trong `game_driving/`, khoảng 40 giây). Công cụ dùng đúng hàm dựng hình của game và in ra: phần bị nắp ca-pô che, mép gương so với đầu xe, đường ra ít đổi số nhất, và ở mỗi điểm dừng thì từng góc xe xung quanh nằm ở đâu.
6. **Viết hướng dẫn** từ các mốc in ra, theo thứ người lái nhìn thấy (gương ngang mũi xe bên, góc trước cách xe trước bao nhiêu), không chỉ theo mét.
7. **Lái thử** bằng vật lý của game và **chụp ảnh** ở từng điểm dừng, so vị trí trong gương với số công cụ in ra.

### 10.2. Công thức

Tâm quay nằm trên đường kéo dài cầu sau, cách tim xe `Rmin`. Với `F` = khoảng cách cầu sau tới cản trước:

```
bán kính trong (sườn xe)      rin  = Rmin − W/2                         = 2,81 m
bán kính ngoài (góc trước)    rout = xa nhất từ tâm quay tới thân xe     = 5,49 m
lối đi cần để ra một lần      A    = rout − √(rin² − (Rmin − c)²) − n
```

`c`: từ tim xe mình tới sườn xe bên cạnh. `n`: mũi xe bên lùi sau miệng ô. Nếu `c > Rmin` thì bỏ số hạng `(Rmin − c)²`. Lối đi nhỏ hơn `A` thì bắt buộc phải lùi. Đây là mức chạm sát, chưa cộng khoảng an toàn.

Nắp ca-pô che: tia từ mắt `E` qua điểm `(u, top)` trên nắp tới vị trí cách đầu xe `d` mét có độ cao:

```
z(d) = lớn nhất theo u của   Ey + (top(u) − Ey) · (F + d − Ex) / (u − Ex)
```

Vật thấp hơn `z(d)` thì không thấy. Mép gương so với đầu xe: dùng công thức mục 6.1 cho cả hai bên.

Điểm trong gương: `onMirror()` cho toạ độ ngang và dọc từ −1 đến 1 (ngang 1 là mép trong sát thân xe, dọc −1 là mép dưới). Ngoài khoảng đó, hoặc bị thân xe mình hay xe khác chắn, là không thấy.

### 10.3. Tầm nhìn của xe đang dùng

Không phụ thuộc bài, chỉ đổi khi đổi xe, mắt hoặc gương.

| Cách đầu xe | 0,2 m | 0,5 m | 1 m | 1,5 m | 2 m | 3 m |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Chỉ thấy vật cao hơn | 0,76 m | 0,71 m | 0,62 m | 0,54 m | 0,45 m | 0,29 m |

Mặt đường trước đầu xe bị che tới **4,7 m**.

| Mép dưới vỏ gương chiếu xuống đường | Trước đầu xe (trong / giữa / ngoài) | Cách sườn xe (trong / giữa / ngoài) |
| :--- | :--- | :--- |
| Gương trái | 0,17 / 0,30 / 0,43 m | 2,41 / 1,92 / 1,42 m |
| Gương phải | 0,09 / 0,32 / 0,55 m | 4,46 / 4,00 / 3,54 m |

Bảng này xếp trong/ngoài theo phía **thân xe**: trong là mép sát thân xe.

### 10.4. Bài 5: ra chuồng, lối đi hẹp

| Xe đỗ | Dài × rộng × cao | Cơ sở | Nguồn |
| :--- | :--- | :--- | :--- |
| Mercedes GLE | 4,924 × 1,947 × 1,797 | 2,995 | tra cứu; nhô đầu 0,925 chỉ có một nguồn |
| Mercedes E (W213) | 4,940 × 1,872 × 1,481 | 2,939 | dài, rộng, cao tra cứu; cơ sở và nhô đầu 0,84 chưa đối chiếu nguồn |
| Wuling Mini EV đời đầu | 2,917 × 1,493 × 1,621 | 1,940 | tra cứu; nhô đầu 0,44 là ước lượng |

Vệt bánh, bán kính lốp, phần gương thò ra và hình khối (`shape`) là ước lượng. Loại xe trong ảnh cũng là nhận dạng bằng mắt.

Ảnh có tỉ lệ khoảng 115 điểm ảnh/m ở mặt đường. Suy ra (`NARROW`):

| Kích thước | Giá trị | Ghi chú |
| :--- | :--- | :--- |
| Bước ô | 3,0 m | vạch 0,15 m, lòng ô 2,85 m |
| Sâu ô | 5,2 m | |
| Miệng ô tới sườn SUV | 3,05 m | đo 2,95 m, sai số khoảng ±0,1 m; lấy 3,05 vì 2,95 chỉ còn hở 0,11 m |
| Miệng ô tới vạch đứt | 2,6 m | |
| Hai xe bên lệch về phía mình | 0,2 m (trái), 0,3 m (phải) | |

Hai xe đứng ở làn bên kia quay đầu sang trái, đúng chiều làn đó (trong ảnh chúng quay ngược; chủ repo yêu cầu xoay lại).

Bài có ba vị trí bắt đầu (`STARTS5`; mở thẳng bằng `?bai=5&tu=ra`, `phai` hoặc `trai`). Xe luôn xuất phát ở làn đúng chiều và đỗ quay đầu ra. Tính từng vị trí: `node tools/tam-nhin.mjs 5 --tu=phai`.

**Từ trong ô đi ra.** Ra một lần cần 3,14 m, chỉ có 3,05 m nên phải lùi một lần:

| Chặng | Quãng | Lệch so với lúc đầu | Chỗ hẹp nhất |
| :--- | :--- | :--- | :--- |
| 1. Tiến thẳng, gương ngang mũi xe bên | 1,74 m | 0° | 0,45 m |
| 2. Tiến, hết lái trái | 1,46 m | 23° | 0,15 m (góc trước phải) |
| 3. Lùi, hết lái phải rồi thẳng | 0,44 m | 29° | 0,27 m |
| 4. Tiến, hết lái trái | 2,52 m | 68° | 0,14 m |
| 5. Tiến thẳng, sang làn bên kia | 6,27 m | 68° | 0,14 m |
| 6. Hết lái trái rồi thẳng | 1,17 + 5,03 m | 86° | 0,18 m |

Cuối chặng 2 gần giống tư thế xe trong ảnh (lệch khoảng 25°).

**Đi từ phải vào, đi từ trái vào.** Cả hai phải đổi số 3 lần. Vị trí tính từ tim ô, dọc theo lối đi:

| | Từ phải | Từ trái |
| :--- | :--- | :--- |
| Dừng để bắt đầu lùi: đuôi xe qua tim ô | 2,5 m | 2,1 m |
| Lúc đó sườn xe cách miệng ô | 0,14 m | 0,20 m |
| Lùi lần một | hết lái trái 4,5 m, thẳng 0,8 m | hết lái phải 4,05 m, thẳng 0,2 m |
| Nhích lên | hết lái phải 1,35 m | hết lái trái 0,5 m |
| Lùi lần hai | hết lái trái 0,2 m, thẳng 2,85 m | hết lái phải 1,6 m, thẳng 1,4 m, hết lái trái 0,3 m |
| Chỗ hẹp nhất cả đường | 0,14 m | 0,19 m |

Lái thử bằng `simulation.js`: cả ba đạt 100 điểm, không va chạm. Bài hẹp nên ở vài chặng lệch 5 cm mà không chỉnh lại là quẹt.

**Dò đường vào ô:** dò xuôi từ ngoài vào ô chật rất khó tìm ra. Xe chạy theo cung tròn nên đi được chiều này thì đi được chiều ngược lại với cùng góc lái. `planIn()` dò từ tư thế đã đỗ (`level.parkIn`) ra tới làn xuất phát, lật ngược lại, rồi nối với chỗ xuất phát bằng một đoạn thẳng và hai cung ngược chiều.

### 10.5. Bài 6: ghép ngang giữa hai xe, đối diện có xe đỗ

`level6()`, số đo ở `KERBSIDE`. Yêu cầu của chủ repo: đường ghép tốt nhất luôn cách mọi vật cản ít nhất **0,5 m** (`level.keep`), tính cả gương của xe mình và xe đỗ.

Ảnh có tỉ lệ khoảng 130 đến 150 điểm ảnh/m (đo trên thân xe, sai số chừng ±0,3 m). Lối đi và ô phải nới so với ảnh:

| Kích thước | Trong ảnh | Trong game |
| :--- | :--- | :--- |
| Lối đi giữa hai hàng xe | khoảng 2,8 m | 4,2 m |
| Khoảng trống giữa hai xe trắng | khoảng 6,6 m | 7,0 m |
| Vạch vàng tới sườn xe đen | khoảng 0,8 m | 0,8 m |

Khoảng cách lớn nhất giữ được khi ghép một lần lùi, dò mọi góc chếch, đoạn thẳng và chỗ dừng (0 là không ghép được):

| Ô \ lối đi | 2,8 m | 3,4 m | 3,6 m | 3,8 m | 4,0 m | 4,2 m | 4,4 m |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 6,3 m | 0 | 0,15 | 0,15 | 0,15 | 0,15 | 0,15 | 0,15 |
| 6,65 m | 0 | 0,20 | 0,30 | 0,39 | 0,44 | 0,44 | 0,44 |
| 7,0 m | 0 | 0,20 | 0,30 | 0,39 | 0,50 | **0,60** | 0,60 |
| 7,3 m | 0 | 0,20 | 0,30 | 0,39 | 0,50 | 0,60 | 0,71 |

Lối 4,0 m và ô 7,0 m vừa đủ 0,5 m nhưng không còn chỗ cho sai số, nên lấy 4,2 m.

Dịch ngang khi lùi chữ S, dùng để chọn khoảng cách tới xe bên phải lúc dừng (`t`: góc chếch, `s`: đoạn lùi thẳng):

```
dịch ngang = 2 · Rmin · (1 − cos t) + s · sin t      t = 36°, s = 2,2 m → 2,70 m
```

Bài có ba vị trí bắt đầu (`STARTS6`; mở thẳng bằng `?bai=6&tu=trai`, `phai` hoặc `ra`). Đường lái khi đi từ trái:

| Chặng (`level.way`) | Quãng | Lệch | Chỗ hẹp nhất |
| :--- | :--- | :--- | :--- |
| 1. Tiến thẳng, sườn cách xe trắng 0,9 m, đuôi ngang đuôi xe trắng trước | 16,7 m | 0° | 0,60 m |
| 2. Lùi, hết lái phải | 2,3 m | 36° | 0,62 m |
| 3. Lùi thẳng | 2,2 m | 36° | 0,62 m |
| 4. Lùi, hết lái trái | 2,3 m | 0° | 0,61 m |

Lệch 5 cm ở một chặng còn cách ít nhất 0,55 m, lệch 10 cm còn 0,49 m; cả hai vẫn gọn trong ô. Lái thử bằng `simulation.js`: 100 điểm, đổi số 1 lần.

**Đi từ phải vào:** ô nằm bên trái, đường lái đối xứng qua giữa ô: tiến 15 m, lùi hết lái trái 2,3 m, lùi thẳng 2,2 m, lùi hết lái phải 2,3 m. Chỗ hẹp nhất 0,60 m; lệch 5 cm còn 0,55 m. Xe đỗ quay đầu ngược với hai xe trắng và mũi tên của làn. Ngoài đường hai chiều thì phải đỗ bên phải theo chiều đi, nên vị trí này chỉ để tập ghép bên trái.

**Từ trong ô đi ra:** xe đỗ chính giữa ô, trước và sau đều hở 1,29 m.

| Chặng | Quãng |
| :--- | :--- |
| 1. Lùi thẳng | 0,65 m |
| 2. Tiến, hết lái trái | 2,3 m |
| 3. Tiến thẳng | 2,2 m |
| 4. Tiến, hết lái phải | 2,2 m |
| 5. Tiến thẳng vào ô đích | 2,9 m |

Chỗ hẹp nhất cả đường 0,62 m; lệch 5 cm ở một chặng còn 0,53 m, lệch 10 cm còn 0,42 m.

Xe máy (`PARKED.scooter`): Honda Vision 110, dài 1,925 × rộng 0,686 × cao 1,125 m theo Honda Anh; chiều dài cơ sở 1,28 m, bán kính bánh và nhô đầu là ước lượng. Hai xe đen, hai xe trắng dùng số đo Mercedes E, xe kem dùng số đo GLE (nhận dạng bằng mắt, không chắc đúng loại).

Khác với ảnh: hàng xe bên trái quay đầu ngược chiều xe mình, vì nằm bên kia vạch vàng (theo cách chủ repo đã sửa ở bài 5).

`level.way` là đường lái chuẩn khai báo sẵn: `tools/tam-nhin.mjs` đo đúng đường đó thay vì tự dò, và in thêm khoảng cách còn lại khi lái lệch. Dùng khi đường máy dò ra không giống cách người lái làm.

### 10.6. Bài 3: ra vào ô trống giữa các xe

`level3()`. Tám ô 5,43 × 2,33 m, đường rộng 5,32 m, ba ô trống A-01, A-05, A-08 (`FREE3`). Chỗ xuất phát ở `STARTS3`, đích ở `GOALS3` (`from` ghi đích nào đi được từ chỗ nào): 6 cách lùi vào ô, 6 cách từ trong ô đi ra (rẽ trái, rẽ phải) và 4 cách đậu đầu vào trong (cuối mục). Tập ra khỏi ô thì ra hẳn mặt đường là xong: khung đích rộng hết lòng đường, lệch hướng tới 20° vẫn đạt (`road3()`). Mở thẳng: `?bai=3&tu=trai&vao=o8`. Hai đầu dãy chừa 7,9 m tính từ tim ô ngoài cùng để đủ chỗ quay.

Mười hai cách lùi vào và đi ra dùng chung một lời giải (`way`), từ phải sang thì đối xứng lại:

1. Chạy dọc đường, tim xe cách miệng ô 3,0 m; dừng khi tâm cầu sau qua tim ô đích đúng `Rmin` = 3,68 m. Mắt người lái lúc đó cách tim ô 4,64 m, vừa bằng hai bước ô (4,66 m), nên mốc là vai ngang giữa ô thứ hai sau ô đích.
2. Lùi hết lái một cung 90° (`Rmin · π/2` = 5,78 m), rồi lùi thẳng 3,36 m.
3. Từ trong ô ra: đi ngược lại đúng cung đó, tiến thẳng 3,36 m rồi hết lái 5,78 m.

Tim xe cách miệng ô bao nhiêu thì lúc quay hở được chừng này (chưa kể khe 0,2 m giữa hai gương khi đã nằm trong ô):

| Cách miệng ô | 3,4 m | 3,2 m | 3,0 m | 2,9 m trở xuống |
| :--- | :--- | :--- | :--- | :--- |
| Lùi một cung | 0,10 | 0,30 | **0,50** | phải tiến chếch đầu xe trước, tối đa 0,54 |

Lái thử bằng `simulation.js`: cả 12 cách đạt 100 điểm, lùi vào đổi số một lần, đi ra không phải đổi số, lệch 10 cm ở một chặng vẫn vào được.

**Đậu đầu vào trong** (`noseIn3()`, chỉ ở ô A-05; `?bai=3&tu=trai&vao=dau5`, `?bai=3&tu=dau5&vao=ratrai`): đường rộng 5,32 m không đi được một lần, vì góc trước phía ngoài văng ra 5,49 m tính từ tâm quay và chạm xe đỗ phía sau ô. Phải đổi số hai lần. Đi vào là đường lùi ra chạy ngược lại, nên chỉ dò một lần (`NOSE3`):

| Lùi ra | Quãng | Lệch | Chỗ hẹp nhất |
| :--- | :--- | :--- | :--- |
| 1. Lùi thẳng | 3,4 m | 0° | 0,20 m (gương trong ô) |
| 2. Lùi, hết lái | 1,7 m | 26° | 0,46 m |
| 3. Tiến, hết lái ngược lại | 1,25 m | 46° | 0,47 m |
| 4. Lùi, hết lái như chặng 2 | 2,83 m | 90° | 0,53 m |

Xe song song khi tim xe cách miệng ô 3,7 m. Lái thử: cả bốn cách đạt 100 điểm. Đi vào thì chặng cuối nhạy: lệch 10 cm ở một cung mà không chỉnh lại thì có trường hợp quẹt gương xe bên cạnh; lùi ra thì không.

## 11. Camera lùi

`render3d/backcam.js`; vẽ lên màn hình giữa trong `drawBackCam()` ở `render3d/renderer.js`.

### 11.1. Khi nào hiện

Vào số R thì màn hình giữa chuyển sang camera, ra khỏi R thì tắt. Ô "Camera lùi" (phím K) bật tắt, dùng được ở mọi chế độ kể cả Thi: người dùng tự chọn, vì không tìm thấy quy định về camera lùi trong Thông tư 108/2026 và QCVN 15:2026.

### 11.2. Vị trí và ống kính

| Hằng số (`CAM`) | Ý nghĩa | Giá trị |
| :--- | :--- | :--- |
| `h` | cao so với mặt đường | 0,86 m |
| `back` | thò ra sau cản | 0,06 m |
| `tilt` | chúc xuống | 30° |
| `half` | nửa góc nhìn ngang | 62° (cả ảnh 124°) |
| `asp` | tỉ lệ ảnh | 460 : 300 |

Đây là số ước lượng theo camera lùi thường gặp, chưa đo trên xe thật.

Ống kính mắt cá: điểm lệch góc `r` so với trục ống kính nằm cách tâm ảnh một đoạn tỉ lệ với `r` (ống kính thường thì tỉ lệ với `tan r`). GPU chỉ dựng được ảnh phẳng, nên game dựng ảnh phẳng đủ rộng rồi bẻ cong bằng lưới 28 × 28 ô (`warpInto`). Ảnh lật trái phải: bên phải màn hình là bên phải xe.

`onCam()` cho vị trí của một điểm trên ảnh (−1 đến 1). Mặt đường ở tim xe, sau cản:

| Cách cản sau | 0,3 m | 0,5 m | 1 m | 2 m | 3 m | rất xa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Vị trí dọc trên ảnh | −1,10 (khuất) | −0,81 | −0,31 | 0,15 | 0,34 | 0,74 |

Mặt đường sát cản dưới khoảng 0,4 m không thấy được.

### 11.3. Vạch dẫn

- Đường màu: chỗ hai góc cản sau sẽ đi qua nếu giữ nguyên vô lăng, tính bằng `advance()` như xe chạy thật. Đỏ tới 0,5 m, vàng tới 1 m, xanh tới 3 m.
- Vạch ngang ở 0,5; 1; 2; 3 m quãng lùi của tâm cầu sau. Khi lùi thẳng thì bằng khoảng cách từ cản sau.
- Đường xám mờ: bề ngang xe nếu lùi thẳng.
- Vạch dẫn nằm trên mặt đường. Vật có chiều cao (cản xe khác, tường) trông **xa hơn thực tế** so với vạch, giống camera thật.

Kiểm tra: ở vị trí xuất phát bài 5, mép trong vạch cuối ô cách cản sau 0,495 m và trùng vạch dẫn 0,5 m.
