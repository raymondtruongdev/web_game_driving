// Trạng thái phiên chơi hiện tại, dùng chung cho mọi module (đọc trực tiếp, đổi bằng setSession)
let level, car, G;
function setSession(l, c, g) { level = l; car = c; G = g; }
const keys = {};
const view = { overview:false };

export { level, car, G, setSession, keys, view };
