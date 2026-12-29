// Tên và hướng dẫn từng bài, đánh số theo Phụ lục III Thông tư 108/2026/TT-BCA (hạng B: 11 bài).
// Thông tư cho phép sân xếp bài 2 đến 10 theo thứ tự khác; trên sân này là 7, 9, 10, 8.
const EX = ["", "Xuất phát", "Nhường người đi bộ", "Dừng và khởi hành trên dốc", "Vệt bánh xe, đường vuông góc", "Ngã tư đèn tín hiệu",
  "Đường vòng quanh co", "Ghép xe dọc", "Ghép xe ngang", "Dừng nơi đường sắt", "Thay đổi số trên đường bằng", "Kết thúc"];
const HELP = [ "",
  "Thắt dây (B), bật xi nhan trái (,), đi qua vạch trong 20 giây, tắt xi nhan sau vạch khoảng 5 m.",
  "Dừng trước vạch, đầu xe cách vạch không quá 0,5 m, rồi đi tiếp.",
  "Dừng đúng vạch, giữ phanh (Space). Đi tiếp trong 30 giây, không để tụt dốc quá 0,5 m.",
  "Rẽ TRÁI vào nhánh HẠNG B (đi thẳng là của hạng C). Hai bánh phải lọt qua vệt, rồi rẽ trái, rẽ phải trong đường vuông góc, không đè vạch.",
  "Đèn đỏ thì dừng trước vạch (nên trong 0,5 m, quá 1 m bị trừ điểm). Đèn xanh qua ngã tư trong 20 giây. Rẽ trái bật xi nhan trái (phím dấu phẩy), rẽ phải bật xi nhan phải (phím dấu chấm).",
  "Rẽ PHẢI vào chữ S HẠNG B (đi thẳng là của hạng C). Cua trái rồi cua phải, giữ xe giữa hai vạch.",
  "Rẽ PHẢI vào ngách HẠNG B, tiến qua khỏi ô đỗ bên trái, lùi toàn bộ xe vào ô, dừng 1 giây. Ra khỏi ngách thì rẽ phải đi tiếp.",
  "Bỏ qua ô dài của hạng C gặp trước, vào ô HẠNG B ngay sau đó. Lùi cho toàn bộ thân xe vào ô, dừng 1 giây chờ tiếng báo, rồi đi ra.",
  "Dừng trước vạch, đầu xe cách vạch không quá 0,5 m.",
  "Qua vạch xanh 1: giữ ga (W hoặc bàn đạp GA) cho xe lên TRÊN 24 km/h trước vạch 2. Qua vạch 2: nhả ga, đạp phanh xuống dưới 24 km/h trước vạch 3. Xe số tự động nên chỉ chấm tốc độ.",
  "Bật xi nhan phải (.) trước khi qua vạch kết thúc." ];

export { EX, HELP };
