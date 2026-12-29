// Tên và hướng dẫn từng bài, đánh số theo Phụ lục III Thông tư 108/2026/TT-BCA (hạng B: 11 bài).
// Thông tư cho phép sân xếp bài 2 đến 10 theo thứ tự khác; trên sân này là 7, 9, 10, 8.
const EX = ["", "Xuất phát", "Nhường người đi bộ", "Dừng và khởi hành trên dốc", "Vệt bánh xe, đường vuông góc", "Ngã tư đèn tín hiệu",
  "Đường vòng quanh co", "Ghép xe dọc", "Ghép xe ngang", "Dừng nơi đường sắt", "Thay đổi số trên đường bằng", "Kết thúc"];
const HELP = [ "",
  "Thắt dây (B), bật xi nhan trái (Z), đi qua vạch trong 20 giây, tắt xi nhan sau vạch khoảng 5 m.",
  "Dừng trước vạch, đầu xe cách vạch không quá 0,5 m, rồi đi tiếp.",
  "Dừng đúng vạch, giữ phanh (Space). Đi tiếp trong 30 giây, không để tụt dốc quá 0,5 m.",
  "Rẽ TRÁI vào nhánh HẠNG B (đi thẳng là của hạng C). Hai bánh phải lọt qua vệt, không đè vạch ở đoạn vuông góc.",
  "Đèn đỏ thì dừng trước vạch (nên trong 0,5 m, quá 1 m bị trừ điểm). Đèn xanh qua ngã tư trong 20 giây. Rẽ trái bật Z, rẽ phải bật X.",
  "Rẽ PHẢI vào chữ S HẠNG B (đi thẳng là của hạng C). Giữ xe giữa hai vạch.",
  "Vào chỗ ghép HẠNG B (ô nhỏ, gặp trước). Lùi toàn bộ xe vào ô, dừng 1 giây, rồi đi ra. Ô lớn phía sau là của hạng C1.",
  "Vào chỗ ghép HẠNG B (ô nhỏ, gặp trước). Lùi cho toàn bộ thân xe vào ô, dừng 1 giây chờ tiếng báo, rồi đi ra. Ô dài phía sau là của hạng C.",
  "Dừng trước vạch, đầu xe cách vạch không quá 0,5 m.",
  "Giữa vạch xanh 1 và 2 tăng tốc lên TRÊN 24 km/h (kéo thanh tốc độ tối đa lên trước), rồi giảm xuống dưới 24 km/h trước vạch xanh 3. Xe số tự động nên chỉ chấm tốc độ.",
  "Bật xi nhan phải (X) trước khi qua vạch kết thúc." ];

export { EX, HELP };
