import { courseRules } from "./course/exam.js";
import { courseLevel } from "./course/layout.js";
import { level1, level2, level3, level4, level5, level6, STARTS3, GOALS3, STARTS5, STARTS6 } from "./practice.js";

// Danh sách bài tập, các bài theo chuẩn sát hạch đứng đầu. Thêm module mới: viết file trong thư mục này rồi thêm một mục.
// build(car, from, to) trả về mặt bằng; starts, goals (tuỳ chọn) là các vị trí bắt đầu và ô đích cho chọn, value được truyền vào from, to; rules (tuỳ chọn) là luật chấm riêng, xem courseRules.
const LEVELS = [
  { name:"★ Bài thi liên tục hạng B (sa hình)", build:courseLevel, rules:courseRules },
  { name:"1. Ghép xe dọc (chuẩn sát hạch)", build:level1 },
  { name:"2. Ghép xe ngang (chuẩn sát hạch)", build:level2 },
  { name:"3. Ra vào ô trống giữa các xe", build:level3, starts:STARTS3, goals:GOALS3 },
  { name:"4. Lùi vào ô chéo 60°", build:level4 },
  { name:"5. Ra vào chuồng, lối đi hẹp có xe đối diện", build:level5, starts:STARTS5 },
  { name:"6. Ghép xe ngang giữa hai xe, đối diện có xe đỗ", build:level6, starts:STARTS6 },
];

export { LEVELS };
