# Nguồn tham khảo cho sa hình hạng B

Ghi lại ngày 29/12/2026.

## Sơ đồ và kích thước
- QCVN 15:2026/BCA, trung tâm sát hạch lái xe (bản PDF trên chinhphu.vn, 37 trang; có hình vẽ từng bài và kích thước, hiệu lực 01/07/2026):
  https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/1.-qcvn-15-2026.pdf
- Bản DOC của QCVN 15:2026 trên bocongan.gov.vn (xuất hiện trong kết quả tra cứu, chưa dùng để đối chiếu):
  https://bocongan.gov.vn/media/bca-media/library-20260716153352-e34697b7-5ac5-407f-9f4d-3c3e92675cc6-qcvn-15-2026.doc

QCVN chỉ vẽ từng bài, không có mặt bằng tổng thể. Vị trí các bài và chiều cua trong game bám theo ảnh sơ đồ sân sát hạch thật do chủ repo cung cấp (ảnh ghi www.trungtamthanhcong.edu.vn, không lưu trong repo); chiều cua đã đối chiếu với Hình 10, 12, 13 của QCVN. Buồng lái dựng theo ảnh Kia Seltos do chủ repo cung cấp. `sa_hinh_hang_B.svg` được sinh từ mã game bằng `node tools/sahinh.mjs`. Đường viền mặt đường (`js/levels/course/shape.js`) được sinh bằng `python3 tools/course_shape.py` (cần `shapely`); chạy lại cả hai lệnh sau khi đổi bố cục.

## Chấm điểm
- Thông tư 108/2026/TT-BCA, Phụ lục III, phần B mục I (bản Công báo số 429, 23/07/2026, có lớp chữ). **Đây là nguồn game đang dùng, đã đọc từ văn bản gốc:**
  https://congbao.chinhphu.vn/van-ban/thong-tu-so-108-2026-tt-bca-470055.htm
- Theo Điều 41, thông tư có hiệu lực từ 01/07/2026 nhưng nội dung sát hạch áp dụng từ **01/03/2027**; đến hết 28/02/2027 vẫn sát hạch theo các phụ lục của Thông tư 12/2025.

Chỗ phải tự chọn cách hiểu:
- Dừng ở ngã tư: cột "Các bước thực hiện" ghi không quá 500 mm, cột "Yêu cầu đạt được" ghi 1000 mm. Game trừ điểm khi quá 1 m.
- Bài thay đổi số: thông tư tính cả hạng B số tự động vào 11 bài, còn QCVN 15:2026 mục 2.1.15.11 trừ xe số tự động. Game chỉ chấm phần tốc độ; giữa vạch xanh 1 và 3 thanh "Tốc độ tối đa" không còn giới hạn xe.
- Chưa mô phỏng: chết máy, vòng tua trên 4000 vòng/phút, dừng xe sai chỗ, xi nhan khi rẽ hoặc chuyển làn ngoài ngã tư.

## Văn bản liên quan
- Thông tư 12/2025/TT-BCA:
  https://thuvienphapluat.vn/van-ban/Giao-thong-Van-tai/Thong-tu-12-2025-TT-BCA-sat-hach-cap-giay-phep-lai-xe-su-dung-giay-phep-lai-xe-quoc-te-645271.aspx
- Hình thức, nội dung và trình tự sát hạch từ 01/07/2026:
  https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/thong-bao-van-ban-moi/email/116243/hinh-thuc-noi-dung-va-trinh-tu-sat-hach-lai-xe-tu-1-7-2026
